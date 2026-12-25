// A plasma torch, a slat table and the seat's blank being cut on it, for a tour (seven-tours-20261223): loaded parts (tour.assets), parts
// the page makes from the blank's own outline (rig.procedural), and their places. How to use it: tools/seat-mk7-20261224/README.md,
// "The plasma cutter". Its model and generator: that folder.
// Schematic: the table, the size of the raw sheet, its hold-downs, the order of the cuts and the slot's width. Only the torch is shown
// of what moves it.
//
// Everything follows one number, `cut`: 0 to 1, the share of the whole way the torch goes. The metal in the slot is drawn as
// long as the torch has not been there, so a seek lands on the same picture from either side.
import { FACE, UNIT } from './project-model-tour-seat-fold-20261224.js';
import { fileShader, slotFinishes } from './project-model-tour-seat-kits-20261224.js';
import { triangles } from './seat-sheet-20261224.js';

export const FILE = 'plasma-cutter.c5a2808b068950b4.glb.gz';
export const STEP = 1 / 32; // the file's numbers a millimetre
const TOP = 2 * FACE / UNIT; // the sheet's upper face over the slats, mm
// mm, about the raw sheet's middle, x across the seat, y up its back, z up from the slats: the raw sheet, the slot, how high the torch
// stands while it cuts and how high between two cuts, and the blank's flat coordinates' v at the middle
export const LEAD = 400; // where the lead leaves the torch, mm over its tip
export const TABLE = Object.freeze({ half: Object.freeze([452, 550]), kerf: 1.8, standoff: 2.6, lift: 9, middle: 107.5 });
export const SLOTS = Object.freeze({
  'Slats, burnt steel': { color: '#6b5f55', metalness: 0.45, roughness: 0.78, finish: { spangle: { size: 26 } } },
  'Table, grey paint': { color: '#4d5660', metalness: 0.05, roughness: 0.55 },
  'Pan, galvanised': { color: '#55585b', metalness: 0.35, roughness: 0.75, finish: { spangle: { size: 34 } } }, // (dull and in the slats' shade)
  'Hold-down, black oxide': { color: '#2b2b2d', metalness: 0.55, roughness: 0.42 },
  'Stud and nut, zinc': { color: '#a9acb0', metalness: 0.92, roughness: 0.34 },
  'Torch tip, copper': { color: '#c9713f', metalness: 0.95, roughness: 0.3 },
  'Torch cup, black': { color: '#1e1e20', metalness: 0, roughness: 0.46 },
  'Torch body, pale': { color: '#cfccc0', metalness: 0, roughness: 0.42 },
  'Torch rack, steel': { color: '#83868a', metalness: 0.9, roughness: 0.4 },
  'Torch lead, rubber': { color: '#232325', metalness: 0, roughness: 0.72 },
});

const wound = (ring) => ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
// A ring moved to its right by d (outward if it runs anticlockwise), its corners mitred and no longer than twice that.
export function beside(ring, d) {
  const n = ring.length;
  return ring.map((p, i) => {
    const a = ring[(i + n - 1) % n], b = ring[(i + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v), m = [u[1] / lu, -u[0] / lu], k = [v[1] / lv, -v[0] / lv];
    const s = [m[0] + k[0], m[1] + k[1]], l = Math.hypot(...s) || 1, c = Math.max(0.5, (s[0] * m[0] + s[1] * m[1]) / l);
    return [p[0] + d * s[0] / l / c, p[1] + d * s[1] / l / c];
  });
}
// The same ring without the loops an offset makes in tight corners and in cuts narrower than the slot (up to `reach` points long): a loop's points all go to where it crosses itself, so that
// every point keeps its number.
export function untangled(ring, reach = 40) {
  const out = ring.map((p) => [...p]), n = out.length, side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let round = 0, found = true; found && round < 40; round++) {
    found = false;
    for (let m = 0; m < n; m++) { // a point the ring only runs out to and straight back from
      const a = out[(m + n - 1) % n], b = out[m], d = out[(m + 1) % n], u = [b[0] - a[0], b[1] - a[1]], v = [d[0] - b[0], d[1] - b[1]], l = Math.hypot(...u) * Math.hypot(...v);
      if (l > 1e-9 && (u[0] * v[0] + u[1] * v[1]) / l < -0.995) { out[m] = [...a]; found = true; }
    }
    for (let i = 0; i < n; i++) for (let k = Math.min(reach, n - 2); k >= 2; k--) {
      const j = (i + k) % n, a = out[i], b = out[(i + 1) % n], c = out[j], d = out[(j + 1) % n], s = side(c, d, a), t = side(c, d, b);
      if (!(side(a, b, c) * side(a, b, d) < -1e-12 && s * t < -1e-12)) continue;
      const w = s / (s - t), x = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]; for (let m = 1; m <= k; m++) out[(i + m) % n] = [...x]; found = true;
    }
  }
  return out;
}
const spaced = (ring) => ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4; });
// The way of the cut: every opening of the blank, the nearest one next and the two for the belts after all the round ones, and its outline last.
export function cutPlan(sheet) {
  const loops = sheet.loops.map((loop, k) => { const ring = loop.map(([u, v]) => [u / UNIT, v / UNIT - TABLE.middle]); return { outline: k === 0, blank: (k === 0) === (wound(ring) > 0) ? ring : ring.reverse() }; });
  // (the outline runs anticlockwise and an opening clockwise: the blank is at the left, the slot at the right)
  const left = loops.slice(1), order = []; let here = [-300, -480];
  const near = (loop, p) => { let best = [Infinity, 0]; loop.blank.forEach((q, i) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < best[0]) best = [d, i]; }); return best; };
  const take = (loop) => { const [, i] = near(loop, here); loop.blank = [...loop.blank.slice(i), ...loop.blank.slice(0, i)]; loop.waste = untangled(beside(loop.blank, TABLE.kerf)); loop.way = untangled(beside(loop.blank, TABLE.kerf / 2)); order.push(loop); here = loop.way[0]; };
  const reach = (loop) => Math.max(...loop.blank.map(([x]) => x)) - Math.min(...loop.blank.map(([x]) => x)), belts = left.filter((loop) => (loop.wide = reach(loop) > 60));
  while (left.length) { let best = [Infinity, 0]; left.forEach((loop, k) => { if (belts.includes(loop) && left.length > belts.length) return; const [d] = near(loop, here); if (d < best[0]) best = [d, k]; }); take(left.splice(best[1], 1)[0]); }
  take(loops[0]);
  let at = 0; here = order[0].way[0];
  for (const loop of order) { // `from` and `to`: where on the whole way its cut starts and ends; `long`: along it, point by point
    at += 0.3 * Math.hypot(loop.way[0][0] - here[0], loop.way[0][1] - here[1]) + (loop === order[0] ? 0 : 12); loop.from = at; loop.long = [0];
    loop.way.forEach((p, i) => { const q = loop.way[(i + 1) % loop.way.length]; loop.long.push(loop.long[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
    at += loop.long.at(-1); loop.to = at; here = loop.way[0];
  }
  return Object.freeze({ loops: Object.freeze(order), total: at });
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
// How far along one loop the slot is open, mm.
export const doneOf = (plan, loop, cut) => clamp(clamp(cut) * plan.total - loop.from, 0, loop.long.at(-1));
// Where the torch is: x, y (mm), how high its tip is over the sheet, and whether it cuts.
export function torchAt(plan, cut) {
  const at = clamp(cut) * plan.total, k = plan.loops.findIndex((loop) => at <= loop.to), loop = plan.loops[k < 0 ? plan.loops.length - 1 : k], first = loop.way[0];
  if (at >= loop.from) {
    const done = Math.min(at, loop.to) - loop.from; let i = 0; while (i < loop.way.length - 1 && loop.long[i + 1] < done) i++;
    const p = loop.way[i], q = loop.way[(i + 1) % loop.way.length], t = clamp((done - loop.long[i]) / (loop.long[i + 1] - loop.long[i] || 1));
    return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, height: TABLE.standoff, cutting: at > loop.from && at < loop.to };
  }
  const before = plan.loops[k - 1], from = before ? before.to : 0, home = before ? before.way[0] : first, t = (at - from) / (loop.from - from || 1), s = smooth((t - 0.12) / 0.76);
  return { x: home[0] + (first[0] - home[0]) * s, y: home[1] + (first[1] - home[1]) * s, height: TABLE.standoff + TABLE.lift * Math.min(smooth(t / 0.2), smooth((1 - t) / 0.2)), cutting: false };
}

// options:
//   shown   (pose) => null, or { cut, table = 1, torch = 1, up = 0, waste = 1, line = 0, fade = [900, 1500] }: the cut, 0 to 1; the table's, the torch's and the waste's
//           (raw sheet round the blank, slugs, metal still in the slot) presence, 0 gone; `line`: the dark of the slot at least this wide, mm
//           (a picture of the whole table shows a slot of its true width as a broken hairline: give it one and a half of the screen's pixels);
//           `up`: how far the torch with its lead is lifted off, mm; and where the table goes white with its distance from the torch, mm
//   sheet   the folding seat's own (foldingSeat().sheet)
//   fallen  true: the round pieces and the first of the two for the belts have dropped already, and their holes are open (for a scene that
//           begins with them cut)
//   frame   where the middle of the slats' tops stands in the model's units; the machine's axes are the model's, turned by `turn` degrees
//           about the upright
export function plasmaCutter({ shown, sheet, name = 'plasma', base = './assets/model-tour/seat-mk7-20261224/', wait = 4000, likes = ['Seat sheet', 'Seat cut edges', 'Edging, head tab'], frame = { origin: [0, 0, 0], turn: 0 }, fallen = false } = {}) {
  if (typeof shown !== 'function' || !sheet) throw new Error('Plasma cutter: shown(pose) says how far the cut is; sheet is the blank.');
  const plan = cutPlan(sheet), last = plan.loops.at(-2), lies = (loop) => !fallen || loop.outline || loop === last, a = (frame.turn || 0) * Math.PI / 180, c = Math.cos(a), n = Math.sin(a), o = frame.origin, turn = [0, 0, Math.sin(a / 2), Math.cos(a / 2)];
  const point = ([x, y, z]) => [o[0] + UNIT * (c * x - n * y), o[1] + UNIT * (n * x + c * y), o[2] + UNIT * z];
  // The blank's place on the table, for foldingSeat: held back, bends 0.
  const place = [[c, n, 0], [-n, c, 0], [0, 0, 1], point([0, -TABLE.middle, TOP / 2])];
  const state = (pose) => { const s = shown(pose); return s ? { cut: 0, table: 1, torch: 1, up: 0, waste: 1, line: 0, fade: [900, 1500], ...s } : null; };
  const torch = (s) => torchAt(plan, s.cut);

  // ---- the waste: the sheet round the blank and the slugs, and the metal still in the slot ----
  const box = [[TABLE.half[0], -TABLE.half[1]], [TABLE.half[0], TABLE.half[1]], [-TABLE.half[0], TABLE.half[1]], [-TABLE.half[0], -TABLE.half[1]]];
  const waste = (() => {
    const faces = { position: [], index: [], uv: [] }, walls = { position: [], index: [], uv: [] };
    const plate = (outer, holes) => { const { points, triangles: list } = triangles(outer, holes); for (const side of [1, -1]) { const from = faces.position.length / 3; for (const [x, y] of points) { faces.position.push(...point([x, y, side > 0 ? TOP : 0])); faces.uv.push(x, y + TABLE.middle); } for (const t of list) faces.index.push(...(side > 0 ? t : [t[0], t[2], t[1]]).map((i) => from + i)); } };
    const wall = (ring) => { let long = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], from = walls.position.length / 3, next = long + Math.hypot(q[0] - p[0], q[1] - p[1]); walls.position.push(...point([p[0], p[1], 0]), ...point([q[0], q[1], 0]), ...point([q[0], q[1], TOP]), ...point([p[0], p[1], TOP])); walls.uv.push(long, -1, next, -1, next, 1, long, 1); walls.index.push(from, from + 1, from + 2, from, from + 2, from + 3); long = next; }); };
    for (const loop of plan.loops) { const own = spaced(loop.waste).reverse(); if (loop.outline) { plate(box, [own]); wall(box); wall(own); } else if (lies(loop)) { plate(own, []); wall(own); } } // (the waste is at the slot's right: turned, it is at its own left)
    return { faces, walls };
  })();
  const arrays = ({ position, index, uv }) => ({ position: Float32Array.from(position), index: (position.length / 3 > 65535 ? Uint32Array : Uint16Array).from(index), attributes: { uv: { array: Float32Array.from(uv), size: 2 } } });
  const quads = plan.loops.filter(lies).flatMap((loop) => loop.blank.map((unused, i) => [loop, i]));
  const slot = (s, array) => {
    let v = 0; const put = (x, y, z) => { const p = point([x, y, z]); array[v++] = p[0]; array[v++] = p[1]; array[v++] = p[2]; };
    for (const [loop, i] of quads) {
      const done = doneOf(plan, loop, s.cut), from = loop.long[i], to = loop.long[i + 1], t = clamp((done - from) / (to - from || 1)), j = (i + 1) % loop.blank.length, mix = (ring) => [ring[i][0] + (ring[j][0] - ring[i][0]) * t, ring[i][1] + (ring[j][1] - ring[i][1]) * t], [ax, ay] = mix(loop.blank), [bx, by] = mix(loop.waste), [dx, dy] = loop.blank[j], [ex, ey] = loop.waste[j];
      for (const z of [TOP, 0]) { put(ax, ay, z); put(bx, by, z); put(ex, ey, z); put(dx, dy, z); }
    }
    return array;
  };
  const slotIndex = quads.flatMap((unused, k) => { const b = 8 * k; return [b, b + 1, b + 2, b, b + 2, b + 3, b + 4, b + 6, b + 5, b + 4, b + 7, b + 6]; }), slotUv = quads.flatMap(([loop, i]) => { const j = (i + 1) % loop.blank.length; return [0, 1].flatMap(() => [loop.blank[i], loop.waste[i], loop.waste[j], loop.blank[j]].flatMap(([x, y]) => [x, y + TABLE.middle])); });
  // Behind the torch the slot is dark: a strip in it, as far as it is cut; if `line` is wider than the slot, a strip that wide just over the sheet.
  const dark = (s, array) => {
    const more = Math.max(0, (s.line || 0) - TABLE.kerf) / 2 / TABLE.kerf, high = more > 0 ? TOP + 0.05 : 0.55 * TOP; let v = 0;
    for (const [loop, i] of quads) {
      const done = doneOf(plan, loop, s.cut), from = loop.long[i], to = loop.long[i + 1], t = clamp((done - from) / (to - from || 1)), j = (i + 1) % loop.blank.length, mix = (ring) => [ring[i][0] + (ring[j][0] - ring[i][0]) * t, ring[i][1] + (ring[j][1] - ring[i][1]) * t];
      const A = loop.blank[i], B = loop.waste[i], C = mix(loop.waste), D = mix(loop.blank), out = ([x, y], [a, b]) => [x + (x - a) * more, y + (y - b) * more];
      for (const [x, y] of [out(A, B), out(B, A), out(C, D), out(D, C)]) { const p = point([x, y, high]); array[v++] = p[0]; array[v++] = p[1]; array[v++] = p[2]; }
    }
    return array;
  };
  const darkIndex = quads.flatMap((unused, k) => { const b = 4 * k; return [b, b + 1, b + 2, b, b + 2, b + 3]; });
  const procedural = Object.freeze([
    Object.freeze({ name: `${name}-raw`, material: Object.freeze({ like: likes[0] }), vertices: waste.faces.position.length / 3, build: () => arrays(waste.faces), changed: () => '' }),
    Object.freeze({ name: `${name}-raw-edges`, material: Object.freeze({ like: likes[1] }), vertices: waste.walls.position.length / 3, build: () => arrays(waste.walls), changed: () => '' }),
    Object.freeze({ name: `${name}-slot`, material: Object.freeze({ like: likes[0] }), vertices: 8 * quads.length, build: () => ({ position: slot({ cut: 0 }, new Float32Array(24 * quads.length)), index: (8 * quads.length > 65535 ? Uint32Array : Uint16Array).from(slotIndex), attributes: { uv: { array: Float32Array.from(slotUv), size: 2 } } }),
      changed: (pose) => String(state(pose)?.cut ?? 0), positions: (pose, array) => slot(state(pose) || { cut: 0 }, array), normals: (array) => { for (let i = 0; i < array.length; i += 3) { array[i] = 0; array[i + 1] = 0; array[i + 2] = Math.floor(i / 12) % 2 ? -1 : 1; } } }),
    Object.freeze({ name: `${name}-slot-dark`, material: Object.freeze({ like: likes[2] }), vertices: 4 * quads.length, build: () => ({ position: dark({ cut: 0 }, new Float32Array(12 * quads.length)), index: (4 * quads.length > 65535 ? Uint32Array : Uint16Array).from(darkIndex) }),
      changed: (pose) => { const s = state(pose); return `${s?.cut ?? 0}|${s?.line ?? 0}`; }, positions: (pose, array) => dark(state(pose) || { cut: 0 }, array), normals: (array) => { for (let i = 0; i < array.length; i += 3) { array[i] = 0; array[i + 1] = 0; array[i + 2] = 1; } } }),
  ]);

  // ---- the loaded parts ----
  const plain = Object.freeze({ machine: true, shader: fileShader({ step: STEP }) }), under = Object.freeze({ machine: true, shader: fileShader({ step: STEP, behind: [150, 205] }) }), tip = (s) => { const t = torch(s); return [t.x, t.y, TOP + t.height + s.up]; };
  const PLACES = {
    table: (s) => [point([0, 0, 0]), s.table], holds: (s) => [point([0, 0, 0]), s.table * Math.min(1, s.waste * 1.0001)],
    torch: (s) => [point(tip(s)), s.torch], lead: (s) => { const [x, y, z] = tip(s); return [point([x, y, z + LEAD]), s.torch]; }, // (the lead's own origin: where it leaves the torch)
  };
  // (the torch and its lead cast no shadow: the stage's light reaches only part of a table that stands beside the model, and a shadow this long
  // jumped in and out where the torch crossed its edge)
  const parts = Object.freeze(Object.keys(PLACES).map((id) => Object.freeze({ name: `${name}-${id}`, file: 'plasma-cutter', node: `plasma-${id}`, material: id === 'table' || id === 'holds' ? under : plain, fades: id !== 'table', cast: id !== 'torch' && id !== 'lead', place: (channels, pose) => at(id, pose) })));
  const files = Object.freeze({ 'plasma-cutter': Object.freeze({ file: FILE, scale: UNIT }) });
  function at(id, pose) {
    const s = state(pose); if (!s) return { position: o, quaternion: turn, scale: [1, 1, 1], visible: false };
    if (id === 'raw' || id === 'raw-edges' || id === 'slot' || id === 'slot-dark') return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], scale: [1, 1, 1], visible: s.waste > 0.002 && (id !== 'slot' || s.cut < 1) && (id !== 'slot-dark' || s.cut > 0), opacity: s.waste };
    const [position, presence] = PLACES[id](s), t = torch(s);
    const reach = id === 'holds' ? 1.3 : 1; // (they lie on the sheet, which stays: a hold-down faded to white would be a white patch on it)
    return { position, quaternion: turn, scale: [1, 1, 1], visible: presence > 0.002, opacity: 1, fade: { focus: point([t.x, t.y, TOP]), near: reach * s.fade[0] * UNIT, far: reach * s.fade[1] * UNIT, presence: smooth(presence) } };
  }
  const finish = async ({ THREE }) => slotFinishes({ THREE, slots: SLOTS });
  return { plan, parts, files, finish, procedural, place, point, torchAt: (cut) => torchAt(plan, cut), has: (part) => part.startsWith(`${name}-`), placeOf: (part, pose) => at(part.slice(name.length + 1), pose),
    assets: Object.freeze({ base, wait, sets: [['plasma-cutter']], files, parts, finish }) };
}
