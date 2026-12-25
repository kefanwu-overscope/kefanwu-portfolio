// Do the parts of the AURA module run into each other when they move?
//
//   node tools/aura-20261223/clearance.mjs [--quick] [--only <sweep>]     prints one line a sweep; exit code 1 when a part runs into another
//
// Triangle against triangle, on the meshes of parts.mjs, in millimetres. Every part is first drawn in by INSET along its own normals, so that faces that lie on
// each other, a shaft in its bore and a screw head on its plate do not count: whatever still crosses is at least about twice INSET deep into the other part.
// SEATED names the few pairs that are meant to stand in each other (a weld bead in its plates, a thread in its hole), each with its reason; those pairs are
// watched too: once one of the two moves, they may only cross where the reason still holds.
import { pathToFileURL } from 'node:url';
import { DRIVE, DRIVES, linkMeshes, CHAIN, OLD_STEERING, oldSteering, OPENING, openingAt, parts, SLIDE, STEERING } from './parts.mjs';
import { along, merge } from './mesh.mjs';
import { linkPlaces } from './chains.mjs';
import { TURNS_WITH_STEERING, TURNS_WITH_WHEEL } from './kit.mjs';

export const INSET = 0.05;
// Pairs that stand in each other on purpose, as [part, part, why]. A name may end in * .
export const SEATED = [
  ['Housing *', 'Housing *', 'welded to each other: tabs, notches and beads'],
  ['Slotted motor plate', 'Motor mount *', 'welded to each other'], ['Motor mount *', 'Motor mount *', 'welded to each other'],
  ['Sprocket bolts', 'Sprocket spacer', 'bolts through a printed spacer (its holes are inside, not drawn)'], ['Sprocket bolts', 'Hub disc', 'threads in the disc (inside, not drawn)'],
  ['Wheel studs', 'Dish hub', 'studs through the dish: the holes lie under the nuts and are not drawn; the studs only slide along them'],
  ['Sleeve screw', 'Printed sleeve', 'its head stands in a pocket'], ['Gear case screws', 'Gear case', 'threads (not drawn)'],
  ['Motor can', 'Motor end cap', 'the open tube of the can ends inside the casting'], ['Motor can', 'Gear case', 'the open tube of the can ends inside the casting'],
  ['Motor shaft', 'Gear case', 'the shaft comes out of the case (inside, not drawn)'], ['Stepper shaft', 'Stepper end plates', 'the shaft comes out of the motor (inside, not drawn)'],
  ['Bracket inserts', 'Blue stepper bracket', 'inserts in the print (their holes are not drawn)'], ['Bracket screws', 'Blue stepper bracket', 'screws in their inserts, in the print (the holes are not drawn)'],
  ['Idler screws', 'Idler screw recesses', 'the cross in the head, drawn as a dark inlay'], ['Stepper cover screws', 'Stepper cover screw recesses', 'the cross in the head, drawn as a dark inlay'], ['Encoder face', 'Encoder face, hole floors', 'the dark bottom of each hole'],
];

// ---- a part ready for testing ----
const LEAF = 4;
export function solid(mesh, inset = INSET) {
  const n = mesh.index.length / 3, p = new Float64Array(mesh.position.length), tri = new Uint32Array(mesh.index), order = Uint32Array.from({ length: n }, (_, i) => i), mid = new Float64Array(3 * n);
  for (let i = 0; i < p.length; i++) p[i] = mesh.position[i] - inset * mesh.normal[i];
  for (let t = 0; t < n; t++) for (let k = 0; k < 3; k++) mid[3 * t + k] = (p[3 * tri[3 * t] + k] + p[3 * tri[3 * t + 1] + k] + p[3 * tri[3 * t + 2] + k]) / 3;
  const nodes = [];   // [lx,ly,lz,hx,hy,hz, left or -1, right, from, to]
  const build = (from, to) => {
    const b = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], c = b.slice();
    for (let i = from; i < to; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const v = p[3 * tri[3 * order[i] + j] + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }
    const at = nodes.push([...b, -1, -1, from, to]) - 1; if (to - from <= LEAF) return at;
    for (let i = from; i < to; i++) for (let k = 0; k < 3; k++) { const v = mid[3 * order[i] + k]; if (v < c[k]) c[k] = v; if (v > c[k + 3]) c[k + 3] = v; }
    const axis = [0, 1, 2].reduce((a, k) => (c[k + 3] - c[k] > c[a + 3] - c[a] ? k : a), 0), half = (from + to) >> 1;
    const part = order.slice(from, to).sort((a, q) => mid[3 * a + axis] - mid[3 * q + axis]); order.set(part, from);
    nodes[at][6] = build(from, half); nodes[at][7] = build(half, to); return at;
  };
  build(0, n); return { p, tri, order, nodes };
}
export const still = { r: [1, 0, 0, 0, 1, 0, 0, 0, 1], t: [0, 0, 0] };
export const shift = (t) => ({ r: still.r, t });
// a turn by `angle` about the axis through `o`: 'u' or 'w', in the sense of along(): from v to w about u, from u to v about w
export function turn(axis, angle, o) {
  const c = Math.cos(angle), s = Math.sin(angle), r = axis === 'u' ? [1, 0, 0, 0, c, -s, 0, s, c] : [c, -s, 0, s, c, 0, 0, 0, 1];
  return { r, t: [0, 1, 2].map((i) => o[i] - r[3 * i] * o[0] - r[3 * i + 1] * o[1] - r[3 * i + 2] * o[2]) };
}
export const after = (b, a) => ({ r: [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [0, 1, 2].reduce((v, k) => v + b.r[3 * i + k] * a.r[3 * k + j], 0))), t: [0, 1, 2].map((i) => b.t[i] + [0, 1, 2].reduce((v, k) => v + b.r[3 * i + k] * a.t[k], 0)) });
const inverse = ({ r, t }) => { const q = [r[0], r[3], r[6], r[1], r[4], r[7], r[2], r[5], r[8]]; return { r: q, t: [0, 1, 2].map((i) => -(q[3 * i] * t[0] + q[3 * i + 1] * t[1] + q[3 * i + 2] * t[2])) }; };

// Does the segment p-q go through the triangle a, b, c?
function cuts(p, q, a, b, c) {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
  const h = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], g = e[0] * h[0] + e[1] * h[1] + e[2] * h[2]; if (Math.abs(g) < 1e-12) return false;
  const s = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / g; if (u < 0 || u > 1) return false;
  const k = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]], v = (d[0] * k[0] + d[1] * k[1] + d[2] * k[2]) / g; if (v < 0 || u + v > 1) return false;
  const t = (f[0] * k[0] + f[1] * k[1] + f[2] * k[2]) / g; return t >= 0 && t <= 1;
}
// The first place where solid A (moved by `ma`) and B (moved by `mb`) cross, or null.
export function crossing(A, ma, B, mb) {
  const m = after(inverse(ma), mb), { r, t } = m, abs = r.map(Math.abs), stack = [[0, 0]];
  const moveB = (i) => { const x = B.p[3 * i], y = B.p[3 * i + 1], z = B.p[3 * i + 2]; return [r[0] * x + r[1] * y + r[2] * z + t[0], r[3] * x + r[4] * y + r[5] * z + t[1], r[6] * x + r[7] * y + r[8] * z + t[2]]; };
  const pointA = (i) => [A.p[3 * i], A.p[3 * i + 1], A.p[3 * i + 2]];
  while (stack.length) {
    const [ia, ib] = stack.pop(), a = A.nodes[ia], b = B.nodes[ib]; let apart = false;
    const cx = (b[0] + b[3]) / 2, cy = (b[1] + b[4]) / 2, cz = (b[2] + b[5]) / 2, hx = (b[3] - b[0]) / 2, hy = (b[4] - b[1]) / 2, hz = (b[5] - b[2]) / 2;
    for (let k = 0; k < 3 && !apart; k++) { const c = r[3 * k] * cx + r[3 * k + 1] * cy + r[3 * k + 2] * cz + t[k], h = abs[3 * k] * hx + abs[3 * k + 1] * hy + abs[3 * k + 2] * hz; apart = c - h > a[k + 3] || c + h < a[k]; }
    if (apart) continue;
    if (a[6] < 0 && b[6] < 0) {
      for (let i = a[8]; i < a[9]; i++) { const ta = 3 * A.order[i], p = [0, 1, 2].map((k) => pointA(A.tri[ta + k]));
        for (let j = b[8]; j < b[9]; j++) { const tb = 3 * B.order[j], q = [0, 1, 2].map((k) => moveB(B.tri[tb + k]));
          for (let k = 0; k < 3; k++) { if (cuts(p[k], p[(k + 1) % 3], q[0], q[1], q[2])) return p[k]; if (cuts(q[k], q[(k + 1) % 3], p[0], p[1], p[2])) return q[k]; } } }
    } else if (b[6] < 0 || (a[6] >= 0 && (a[3] - a[0]) + (a[4] - a[1]) + (a[5] - a[2]) > 2 * (hx + hy + hz))) stack.push([a[6], ib], [a[7], ib]);
    else stack.push([ia, b[6]], [ia, b[7]]);
  }
  return null;
}
const like = (pattern, name) => (pattern.endsWith('*') ? name.startsWith(pattern.slice(0, -1)) : pattern === name);
export const seated = (a, b) => SEATED.find(([p, q]) => (like(p, a) && like(q, b)) || (like(p, b) && like(q, a)));

// ---- what a screw holds, it touches ----
// [fasteners, the part under their heads, washers or nuts, the way from the one to the other]
export const HELD = [
  ['Slot bolts', 'Slotted motor plate', [0, 0, 1]], ['Slot bolt nuts', 'Motor foot', [0, 0, -1]], ['Motor foot', 'Slotted motor plate', [0, 0, -1]],
  ['Mount bolts', 'Motor mount side plate', [1, 0, 0]], ['Mount bolt nuts', 'Housing side, motor side', [-1, 0, 0]], ['Turntable screws', 'Turntable bearing, outer ring', [0, 0, -1]], ['Turntable screw nuts', '80-tooth steering sprocket', [0, 0, 1]],
  ['Base screws', 'Housing base with its ear', [0, 0, 1]], ['Wheel studs', 'Hub disc', [1, 0, 0]], ['Wheel nuts', 'Dish hub', [-1, 0, 0]], ['Sprocket bolts', '16-tooth wheel sprocket', [1, 0, 0]], ['Stepper screws', 'Stepper end plates', [0, 0, 1]],
  ['Cradle screws', 'Encoder cradle', [1, 0, 0]], ['Flange coupling screws', 'Flange coupling', [1, 0, 0]],
  ['Top mount screws', 'Turntable bearing, inner ring', [0, 0, 1]],
];
// The pieces a mesh falls into (points that stand on each other are one).
export function pieces(mesh) {
  const n = mesh.position.length / 3, up = Int32Array.from({ length: n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), out = new Map();
  for (let i = 0; i < n; i++) { const key = [0, 1, 2].map((k) => Math.round(mesh.position[3 * i + k] * 200)).join(); if (seen.has(key)) up[root(i)] = root(seen.get(key)); else seen.set(key, i); }
  for (let t = 0; t < mesh.index.length; t += 3) { up[root(mesh.index[t])] = root(mesh.index[t + 1]); up[root(mesh.index[t + 1])] = root(mesh.index[t + 2]); }
  for (let t = 0; t < mesh.index.length; t += 3) { const r = root(mesh.index[t]); if (!out.has(r)) out.set(r, []); out.get(r).push(mesh.index[t], mesh.index[t + 1], mesh.index[t + 2]); }
  return [...out.values()].map((index) => ({ ...mesh, index }));
}
// The gap in millimetres between each head, washer or nut and what is under it, looked for at eight places round it, on two circles (a hole's broken edge may reach under the inner one). (Shanks and recesses do not count: of the pieces on
// one axis, the widest one that stands lowest is the one that presses.)
export function held(list, [name, on, way]) {
  const mesh = list.find((p) => p.name === name).mesh, under = list.find((p) => p.name === on).mesh, axis = way.findIndex(Boolean), across = [0, 1, 2].filter((k) => k !== axis), sign = way[axis], sites = [], out = [];
  for (const piece of pieces(mesh)) {
    const low = [9e9, 9e9, 9e9], high = [-9e9, -9e9, -9e9]; for (const i of piece.index) for (let k = 0; k < 3; k++) { const v = mesh.position[3 * i + k]; low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v); }
    const at = across.map((k) => (low[k] + high[k]) / 2), wide = Math.min(...across.map((k) => high[k] - low[k])) / 2, face = sign > 0 ? high[axis] : low[axis], site = sites.find((s) => Math.hypot(s.at[0] - at[0], s.at[1] - at[1]) < 0.3);
    if (!site) sites.push({ at, wide, face }); else if (wide > site.wide * 1.02 || (wide > site.wide * 0.9 && (face - site.face) * sign > 0)) Object.assign(site, { wide: Math.max(wide, site.wide), face });
  }
  for (const { at, wide, face } of sites) {
    let near = [];
    for (let k = 0; k < 16; k++) {
      const p = [0, 0, 0], t = Math.PI * (k + 0.5) / 4, r = wide * (k < 8 ? 0.86 : 0.97); p[across[0]] = at[0] + r * Math.cos(t); p[across[1]] = at[1] + r * Math.sin(t); let best = Infinity;
      for (let i = 0; i < under.index.length; i += 3) { const [a, b, c] = [0, 1, 2].map((j) => under.position.slice(3 * under.index[i + j], 3 * under.index[i + j] + 3)), n = [0, 1, 2].map((j) => under.normal[3 * under.index[i] + j]); if (n[axis] * sign > -0.5) continue;
        const hit = (() => { const [x, y] = across, d = (b[x] - a[x]) * (c[y] - a[y]) - (b[y] - a[y]) * (c[x] - a[x]); if (Math.abs(d) < 1e-9) return null; const u = ((p[x] - a[x]) * (c[y] - a[y]) - (p[y] - a[y]) * (c[x] - a[x])) / d, v = ((b[x] - a[x]) * (p[y] - a[y]) - (b[y] - a[y]) * (p[x] - a[x])) / d; return u < 0 || v < 0 || u + v > 1 ? null : a[axis] + u * (b[axis] - a[axis]) + v * (c[axis] - a[axis]); })();
        if (hit !== null && Math.abs((hit - face) * sign) < Math.abs(best)) best = (hit - face) * sign; }
      near.push(best);
    }
    near = near.filter(Number.isFinite).sort((a, b) => Math.abs(a) - Math.abs(b)); out.push({ at: at.map((v) => Math.round(v * 10) / 10), gap: near.length >= 4 ? Math.round(near[3] * 1000) / 1000 : Infinity, places: near.length });
  }
  return out;
}

// ---- the sweeps ----
const degrees = (v) => v * Math.PI / 180;
export const module_ = (hand) => parts({ hand }).map((part) => ({ ...part, solid: solid(part.mesh) }));
// Every pair of parts whose groups stand differently to each other (`place(group)` gives where a group is) and that cross. `first`: stop at the first.
export function contacts(list, place, { first = false, same = false } = {}) {
  const at = new Map(), of = (group) => { if (!at.has(group)) at.set(group, place(group)); return at.get(group); }, out = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], ma = of(a.group), mb = of(b.group); if (!ma || !mb || (!same && ma === mb)) continue; if (seated(a.name, b.name)) continue;
    const p = crossing(a.solid, ma, b.solid, mb); if (p) { out.push([a.name, b.name, p.map((v) => Math.round(v * 10) / 10)]); if (first) return out; }
  }
  return out;
}
const links = (kind) => { const m = linkMeshes(CHAIN[kind]); return { inner: solid(m.inner), outer: solid(merge(m.outer, m.pins)) }; };
// The links of a chain, each a part of its own, standing at `pins`. `frame`: the chain's plane.
export function chainParts(kind, pins, name) {
  const frame = kind === 'drive' ? along('u', [DRIVE.plane, 0, 0]) : along('w', [0, 0, STEERING.plane]), set = links(kind);
  return linkPlaces(pins).map(([x, y, t], i) => { const c = Math.cos(t), s = Math.sin(t), col = [[c, s, 0], [-s, c, 0], [0, 0, 1]].map(([a, b, n]) => [0, 1, 2].map((k) => a * frame.a[k] + b * frame.b[k] + n * frame.c[k])), o = [0, 1, 2].map((k) => frame.o[k] + x * frame.a[k] + y * frame.b[k]);
    return { name: `${name} link ${i + 1}`, solid: i % 2 ? set.outer : set.inner, place: { r: [0, 1, 2].flatMap((k) => [col[0][k], col[1][k], col[2][k]]), t: o } }; });
}
const against = (chain, list, place) => { const out = []; for (const link of chain) for (const part of list) { const m = place(part.group); if (!m) continue; const p = crossing(link.solid, link.place, part.solid, m); if (p) out.push([link.name, part.name, p.map((v) => Math.round(v * 10) / 10)]); } return out; };
const tally = (rows) => { const seen = new Map(); for (const [a, b, p, when] of rows) { const key = `${a.replace(/ link \d+/, '')} | ${b}`; if (!seen.has(key)) seen.set(key, { pair: key, first: when, at: p, times: 0 }); seen.get(key).times++; } return [...seen.values()]; };
const AXLE_AT = [0, 0, 76.2], CENTRE = [0, 0, 0];

export const SWEEPS = {
  // every head, washer and nut sits on what it clamps, within 0.06 mm
  held: () => [-1, 1].flatMap((hand) => { const list = parts({ hand }); return HELD.flatMap((row) => held(list, row).filter(({ gap }) => Math.abs(gap) > 0.06).map(({ at, gap }) => [row[0], `${row[1]} (${gap} mm away)`, at, `hand ${hand}`])); }),
  // nothing stands in anything else, apart from SEATED
  rest: () => [-1, 1].flatMap((hand) => { const list = module_(hand).filter((p) => !p.group.endsWith('_chain')); return contacts(list, () => still, { same: true }).map((c) => [...c, `hand ${hand}`]); }),
  // a full turn of the wheel, with everything that turns with it, against everything else but the chain
  wheel: ({ step }) => { const list = module_(-1).filter((p) => !p.group.endsWith('_chain')), out = []; for (let a = 0; a < 360; a += step * 2) { const m = turn('u', degrees(a), AXLE_AT); out.push(...contacts(list, (g) => (TURNS_WITH_WHEEL.includes(g) ? m : still)).map((c) => [...c, `${a} deg`])); } return out; },
  // the drive chain through two teeth of the wheel's sprocket: after that every link stands where the one two before it stood
  driveChain: ({ step }) => { const list = module_(-1).filter((p) => !p.group.endsWith('_chain')), drive = DRIVES.drive(), out = []; const count = Math.round(16 / step);
    for (let i = 0; i < count; i++) { const a = 2 * Math.PI / 16 * 2 * i / count, { pins, turns } = drive.at(a), wheel = turn('u', turns[0], AXLE_AT), pinion = turn('u', turns[1], [0, DRIVE.shaft[0], DRIVE.shaft[1]]);
      out.push(...against(chainParts('drive', pins, 'Drive chain'), list, (g) => (TURNS_WITH_WHEEL.includes(g) ? wheel : g === 'motor_sprocket' ? pinion : still)).map((c) => [...c, `${(a * 180 / Math.PI).toFixed(1)} deg`])); } return out; },
  // the steering chain through two teeth of the 80, module turned with it
  steeringChain: ({ step }) => { const list = module_(-1).filter((p) => !p.group.endsWith('_chain')), drive = DRIVES.steering(), out = [], count = Math.round(12 / step);
    for (let i = 0; i < count; i++) { const a = degrees(9) * i / count, { pins, turns } = drive.at(a), big = turn('w', turns[0], CENTRE), small = turn('w', turns[1], [...STEERING.stepper, 0]);
      const chain = chainParts('steering', pins, 'Steering chain'); out.push(...against(chain, list, (g) => (TURNS_WITH_STEERING.includes(g) ? big : g === 'stepper_sprocket' ? small : still)).map((c) => [...c, `${(a * 180 / Math.PI).toFixed(1)} deg`])); } return out; },
  // the motor along its slots, from one end to the other (its chain would be opened first)
  slide: ({ step }) => { const out = []; for (const hand of [-1, 1]) { const list = module_(hand).filter((p) => !p.group.endsWith('_chain')), [from, to] = SLIDE[hand];
    for (let i = 0; i <= 12 / step; i++) { const v = from + (to - from) * i * step / 12, m = shift([0, v, 0]); out.push(...contacts(list, (g) => (['drive_motor', 'motor_sprocket', 'slot_bolts'].includes(g) ? m : still)).map((c) => [...c, `hand ${hand}, ${v.toFixed(1)} mm`])); } } return out; },
  // the old steering drive beside the module as it stands, its chain through two teeth of the 80
  oldLayout: ({ step }) => { const list = module_(-1).filter((p) => TURNS_WITH_STEERING.includes(p.group) || p.group === 'top_mount').filter((p) => !p.group.endsWith('_chain')), old = oldSteering(), drive = DRIVES.oldSteering(), out = [], count = Math.round(12 / step), [su, sv] = OLD_STEERING.stepper;
    const own = [...module_(-1).filter((p) => p.name.startsWith('Stepper')).map((p) => ({ ...p, place: shift(old.shift) })), ...old.parts.filter((p) => !p.group.endsWith('_chain')).map((p) => ({ ...p, solid: solid(p.mesh), place: still }))];
    for (const a of own) for (const b of list) { const p = crossing(a.solid, a.place, b.solid, still); if (p) out.push([`old ${a.name}`, b.name, p.map((v) => Math.round(v * 10) / 10), 'at rest']); }
    for (let i = 0; i < count; i++) { const a = degrees(9) * i / count, { pins, turns } = drive.at(a), big = turn('w', turns[0], CENTRE), small = turn('w', turns[1], [su, sv, 0]), chain = chainParts('steering', pins, 'Old steering chain');
      out.push(...against(chain, list, (g) => (TURNS_WITH_STEERING.includes(g) ? big : still)).map((c) => [...c, `${(a * 180 / Math.PI).toFixed(1)} deg`]));
      for (const part of own) out.push(...against(chain, [part], () => (part.name.startsWith('10-tooth') ? small : part.place)).map((c) => [...c, `${(a * 180 / Math.PI).toFixed(1)} deg`])); } return out; },
  // the module apart and together again, along the package's own motion (the chains have faded by then; the deck and its screws are not there)
  opening: ({ step }) => { const list = module_(-1).filter((p) => !p.group.endsWith('_chain') && p.group !== 'deck_screws'), out = []; for (let i = 0; i < OPENING.samples; i += Math.max(1, Math.round(2 * step))) { const f = i / (OPENING.samples - 1), at = new Map(), place = (g) => { const t = openingAt(g, f), key = t.map((v) => v.toFixed(6)).join(); if (!at.has(key)) at.set(key, shift(t)); return at.get(key); }; out.push(...contacts(list, place).map((c) => [...c, f.toFixed(3)])); } return out; },
};
// How far each module can steer before something on it meets the stepper, its bracket or an idler: [least, most] in degrees, seen from above, in the module's own frame.
export function steeringRange(hand, step = 1) {
  const list = module_(hand).filter((p) => !p.group.endsWith('_chain')), out = {};
  for (const way of [-1, 1]) { let a = 0, hit = null; while (!hit && a < 180) { a += step; const m = turn('w', degrees(way * a), CENTRE), c = contacts(list, (g) => (TURNS_WITH_STEERING.includes(g) ? m : still), { first: true }); if (c.length) hit = c[0]; } out[way > 0 ? 'most' : 'least'] = { degrees: way * (a - step), then: hit && `${hit[0]} meets ${hit[1]}` }; }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const step = process.argv.includes('--quick') ? 4 : 1, only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null; let bad = 0;
  for (const [name, sweep] of Object.entries(SWEEPS)) { if (only && only !== name) continue; const from = Date.now(), found = tally(sweep({ step })); bad += found.length; console.log(`${name}: ${found.length ? 'runs into something' : 'clear'} (${((Date.now() - from) / 1000).toFixed(1)} s)`); for (const f of found) console.log(`   ${f.pair}  first ${f.first} at ${f.at}  x${f.times}`); }
  if (!only || only === 'range') for (const hand of [-1, 1]) console.log(`steering, ${hand < 0 ? 'the module at rest in the package' : 'the other module'}: ${JSON.stringify(steeringRange(hand, step > 1 ? 2 : 1))}`);
  process.exitCode = bad ? 1 : 0;
}
