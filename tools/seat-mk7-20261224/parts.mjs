// The Mk.7 driver's seat as a model (2026-12-24): the folded sheet with its fourteen formed holes, edging, hook-and-loop strips, pads,
// six-point harness, screws, the round plate and tubes under it, the cross tube and its two tabs behind it. This file is the one source
// for shapes, places, groups and finishes: build.mjs packs it. No file access: numbers in, meshes out. What is from the CAD, what is
// read from photographs and what is schematic: README.md in this folder.
//
// Small parts are drawn in millimetres on the seat's own flat coordinates: [u, v, w], u to the driver's left, v up the back, w out of the
// sheet toward the driver, 0 its middle surface; `onPanel` lays them on a panel of the finished seat.
import { foldSheet, panelPlaces, ROLL, seatSheet } from '../../seat-sheet-20261224.js';
import { add, circle, creased, cross, dot, hexagon, join, lathe, minus, prism, put, rounded, scale, solid, unit } from './solids.mjs';
import { edging, edgingOver, pad, smoothed, strip, sweep } from './soft.mjs';
import { harness } from './harness.mjs';

export const UNITS_PER_MM = 0.00386066;
const MM = UNITS_PER_MM, FACE = (ROLL[2] - ROLL[0]) / 2 / MM, places = panelPlaces({ bends: 1 }), own = panelPlaces({ bends: 1, place: [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]] });
export const onPanel = (name, mesh) => { const [x, y, z, origin] = places.get(name); return put(mesh, { origin, x, y, z, by: MM }); };
// A point or a way of a panel, in the back's own coordinates (millimetres).
export const spot = (name, [u, v, w]) => { const [x, y, z, o] = own.get(name); return [0, 1, 2].map((k) => o[k] / MM + x[k] * u + y[k] * v + z[k] * w); };
export const ways = (name) => own.get(name).slice(0, 3);
const onBack = (mesh) => onPanel('back', mesh);
const both = (list) => list.flatMap((part) => [part('L', 1), part('R', -1)]);

// ---- finishes. Colours are the page's (sRGB); every number here is by eye, beside the photographs ----
export const SLOTS = Object.freeze([
  { name: 'Aluminium sheet', srgb: '#8f8f8f', metalness: 0.94, roughness: 0.42, finish: { rolled: { tone: 0.12, grain: 0.11, marks: 0.7, wave: 0.9 } } },
  { name: 'Aluminium cut edge', srgb: '#b6b6b6', metalness: 0.88, roughness: 0.5, finish: { cut: { lines: 0.14 } } },
  { name: 'Aluminium bead', srgb: '#8f8f8f', metalness: 0.94, roughness: 0.36, finish: { rolled: { tone: 0, grain: 0, marks: 0, wave: 0, gloss: 1 } } },
  { name: 'Edging, black rubber', srgb: '#1b1b1d', metalness: 0, roughness: 0.62, finish: { dark: { top: 0.36 } } },
  { name: 'Hook-and-loop tape', srgb: '#1b1b1d', metalness: 0, roughness: 0.95, finish: { loops: { pitch: 1.6 } } },
  { name: 'Pad, black leather-like cloth', srgb: '#171615', metalness: 0, roughness: 0.47, finish: { hide: { size: 2.4, depth: 0.5, dent: 1 } } },
  { name: 'Pad, raw edge of the cloth', srgb: '#b3ada0', metalness: 0, roughness: 0.9 },
  { name: 'Belt, blue webbing', srgb: '#26409a', metalness: 0, roughness: 0.6, finish: { webbing: { rib: 1.55, depth: 0.4, edge: 25, sheen: 0.5 }, specular: 0.3 } },
  { name: 'Belt stitching, light blue', srgb: '#6d86d2', metalness: 0, roughness: 0.7 },
  { name: 'Belt patch, black', srgb: '#0f0f11', metalness: 0, roughness: 0.72, finish: { patch: { edge: 19.6, long: 171 }, specular: 0.4 } },
  { name: 'Belt pad, black webbing', srgb: '#1a1a1c', metalness: 0, roughness: 0.78, finish: { webbing: { rib: 1.55, depth: 0.4, edge: 29, sheen: 0.1 } } },
  { name: 'Latch plate, bright steel', srgb: '#a3a6a9', metalness: 0.95, roughness: 0.27, finish: { bright: { scale: 3.4, low: 0.44, span: 0.36 } } },
  { name: 'Buckle, black', srgb: '#1c1c1e', metalness: 0.1, roughness: 0.38, finish: { dark: { top: 0.46 } } },
  { name: 'Adjuster, black steel', srgb: '#202124', metalness: 0.45, roughness: 0.36, finish: { dark: { top: 0.46 } } },
  { name: 'Screw, black oxide', srgb: '#2b2a2c', metalness: 0.65, roughness: 0.42 },
  { name: 'Screw, inside its socket', srgb: '#0c0c0d', metalness: 0, roughness: 0.9, finish: { specular: 0.3 } },
  { name: 'Washer, worn zinc', srgb: '#8b8c8a', metalness: 0.88, roughness: 0.52, finish: { spangle: { size: 7 } } },
  { name: 'Frame, black paint', srgb: '#1e1f21', metalness: 0.05, roughness: 0.6, finish: { specular: 0.4 } },
  { name: 'Frame, cut tube end', srgb: '#8f9194', metalness: 0.85, roughness: 0.45 },
  { name: 'Zinc-plated steel', srgb: '#9ea1a4', metalness: 0.92, roughness: 0.4, finish: { spangle: { size: 15 } } },
  { name: 'Bolt, yellow zinc', srgb: '#b08a3e', metalness: 0.92, roughness: 0.36 },
]);

// ---- the sheet ----
const sheetPoints = () => {
  const sheet = seatSheet({ round: 72, step: 5, across: 8 }), { position, normal } = foldSheet(sheet), pick = (from, to, edge) => {
    const seen = new Map(), mesh = { position: [], normal: [], uv: [], index: [] };
    for (const i of sheet.index.slice(from, to)) { let at = seen.get(i); if (at === undefined) { at = seen.size; seen.set(i, at); mesh.position.push(...position.slice(3 * i, 3 * i + 3)); mesh.normal.push(...normal.slice(3 * i, 3 * i + 3)); mesh.uv.push(...(edge ? [(sheet.flat[2 * i] * 0.8 + sheet.flat[2 * i + 1] * 0.6 + (sheet.flat[2 * i] * 0.6 - sheet.flat[2 * i + 1] * 0.8) * 0.7) / MM, sheet.face[i]] : [sheet.flat[2 * i] / MM, sheet.flat[2 * i + 1] / MM])); } mesh.index.push(at); }
    return mesh;
  };
  return { sheet, faces: pick(0, sheet.cut, false), edges: pick(sheet.cut, sheet.index.length, true) };
};

// ---- edging: runs along the free edges, each inside one panel, from the point of the edge nearest A to the one nearest B ----
function run(loop, A, B) {
  const n = loop.length, near = (p) => { let best = [Infinity, 0, 0]; for (let i = 0; i < n; i++) { const a = loop[i], b = loop[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1] || 1))), o = Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); if (o < best[0]) best = [o, i, t]; } return best; };
  const [, i, s] = near(A), [, j, t] = near(B), at = (k, x) => { const a = loop[k], b = loop[(k + 1) % n]; return [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x]; }, out = [at(i, s)];
  for (let k = (i + 1) % n; k !== (j + 1) % n; k = (k + 1) % n) out.push(loop[k]);
  out.push(at(j, t));
  return out.filter((p, k) => !k || Math.hypot(p[0] - out[k - 1][0], p[1] - out[k - 1][1]) > 0.25);
}
// [name, panel, from, to, leg]: as laid in the photographs, for the left side (the outline runs anticlockwise seen from the driver)
const EDGING = [
  ['arch front', 'arch', [201, -380.5], [245, -380.5]], ['arch outside', 'arch', [250.5, -379.5], [352.6, -190]],
  ['pan side', 'pan', [190.5, -235], [190.5, -84]], ['back side', 'back', [190.5, -68], [190.5, 5]], ['hip curve', 'hip', [201, 17], [267, 31]],
  ['wing lower edge', 'wing', [217, 212.8], [305, 286]], ['ear lower edge', 'ear', [316, 289.2], [389.6, 317]], ['ear outside', 'ear', [389.8, 324], [317, 460.8]],
  ['wing lip', 'wingLip', [311.5, 477.2], [199, 539.3], 5], ['back top', 'head', [170, 539.2], [78, 539.2], 4.4],
];
// The two lengths that run on over the joint of hip and arch, one along the lip, one along the opening below, and the short piece after a gap:
// each from a place on one panel to a place on another, along the sheet's own edge, straight over the joint.
const OVER = [
  ['hip and arch lip', [[364, -169.5], [371.2, -148.5]], 5], ['hip and arch lip, over the joint', [[371, -142], [371, -86], [309.2, 60.4], [219, 203.5]], 5],
  ['arch inside, over the joint', [[269.6, 30], [279, 25.3], [326.1, -81.6], [203, -237.6]], 8],
];
const isWindow = (ring) => { const us = ring.map((p) => p[0]); return Math.max(...us) - Math.min(...us) > 60; }; // a belt's opening, not a round hole
const PLATED = new Set(['1 2', '1 3', '-1 0', '-1 3']); // the pieces over the round plate
const WINDOW_GAPS = [[149.1, -203], [96, -182.7], [28, -239.4], [36, -341.4]];
const ONE = new Set(['back', 'pan', 'head']);
const slug = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// The way a piece comes off the edge it sits on: in the panel's own plane, straight out of the material.
const OFF = {};
function outOf(panel, points) {
  let u = 0, v = 0; for (let i = 1; i < points.length; i++) { u += points[i][1] - points[i - 1][1]; v -= points[i][0] - points[i - 1][0]; }
  const l = Math.hypot(u, v), [x, y] = ways(panel); return add(scale(x, u / l), scale(y, v / l));
}
function edgings(sheet) {
  const loops = sheet.loops.map((loop) => loop.map(([u, v]) => [u / MM, v / MM])), [outline, ...rest] = loops, windows = [1, -1].map((s) => rest.find((l) => isWindow(l) && l.every(([u]) => u * s > 0))), parts = [];
  // (the hip's curve leaves a little to the inside, clear of the piece over the joint, which stays on)
  const lay = (name, panel, points, leg = 8) => { const out = outOf(panel, points); parts.push({ name: `Edging, ${name}`, mesh: onPanel(panel, edging(smoothed(points), { face: FACE, leg })), off: /^hip curve/.test(name) ? unit(add(out, scale(ways(panel)[0], /left$/.test(name) ? -0.2 : 0.2))) : out }); };
  lay('pan front', 'pan', run(outline, [-187.5, -380.54], [187.5, -380.54]));
  lay('head tab', 'head', run(outline, [58.5, 576], [-58.5, 576]), 6);
  for (const [name, panel, a, b, leg] of EDGING) { lay(`${name}, left`, `${panel}${ONE.has(panel) ? '' : 'L'}`, run(outline, a, b), leg); lay(`${name}, right`, `${panel}${ONE.has(panel) ? '' : 'R'}`, run(outline, [-b[0], b[1]], [-a[0], a[1]]), leg); }
  windows.forEach((loop, k) => { // four pieces round each belt opening, with a small gap between two
    const s = k ? -1 : 1, long = loop.map((p, i) => { const q = loop[(i + 1) % loop.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), total = long.reduce((a, b) => a + b, 0);
    const where = (p) => { let best = [Infinity, 0], sum = 0; loop.forEach((a, i) => { const b = loop[(i + 1) % loop.length], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))), o = Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); if (o < best[0]) best = [o, sum + t * long[i]]; sum += long[i]; }); return best[1]; };
    const point = (x) => { x = ((x % total) + total) % total; for (let i = 0; i < loop.length; i++) { if (x <= long[i]) { const b = loop[(i + 1) % loop.length], t = x / (long[i] || 1); return [loop[i][0] + (b[0] - loop[i][0]) * t, loop[i][1] + (b[1] - loop[i][1]) * t]; } x -= long[i]; } return loop[0]; };
    const gaps = WINDOW_GAPS.map(([u, v]) => where([u * s, v])).sort((a, b) => a - b);
    gaps.forEach((g, i) => { const to = i + 1 < gaps.length ? gaps[i + 1] : gaps[0] + total, from = g + 1.6, end = to - 1.6, marks = long.reduce((all, l) => [...all, all.at(-1) + l], [0]).slice(0, -1).flatMap((m) => [m, m + total]).filter((m) => m > from + 0.4 && m < end - 0.4).sort((a, b) => a - b), points = smoothed([from, ...marks, end].map(point)); parts.push({ name: `Edging, belt opening ${s > 0 ? 'left' : 'right'} ${i + 1}`, mesh: onPanel('pan', edging(points, { face: FACE, leg: 8, under: !PLATED.has(`${s} ${i}`) })), off: outOf('pan', points) }); });
  });
  // over the joint: the sheet's edge as it stands folded, one point of its middle surface and the driver's side after another
  const { position } = foldSheet(sheet), folded = new Map(), cell = (v) => Math.round(v * 5e3);
  for (let k = 0; k < sheet.count; k++) { const at = `${cell(sheet.flat[2 * k])},${cell(sheet.flat[2 * k + 1])}`; if (!folded.has(at)) folded.set(at, {}); folded.get(at)[sheet.face[k]] = [0, 1, 2].map((c) => position[3 * k + c] / MM); }
  const corner = ([u, v]) => { for (let k = 0; k < 9; k++) { const hit = folded.get(`${cell(u * MM) + k % 3 - 1},${cell(v * MM) + Math.floor(k / 3) - 1}`); if (hit?.[1] && hit[-1]) return { at: scale(add(hit[1], hit[-1]), 0.5), y: unit(minus(hit[1], hit[-1])) }; } throw new Error(`No point of the sheet at ${u}, ${v}`); };
  const stands = (p) => { let best = [Infinity]; outline.forEach((a, i) => { const b = outline[(i + 1) % outline.length], d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))), o = Math.hypot(p[0] - a[0] - t * d[0], p[1] - a[1] - t * d[1]); if (o < best[0]) best = [o, a, b, t]; }); const [, a, b, t] = best, A = corner(a), B = corner(b); return { at: add(scale(A.at, 1 - t), scale(B.at, t)), y: unit(add(scale(A.y, 1 - t), scale(B.y, t))) }; };
  for (const [n, s] of [['left', 1], ['right', -1]]) for (const [name, way, leg] of OVER) {
    const legs = []; for (let k = 0; k < way.length; k += 2) { const [a, b] = [way[k], way[k + 1]]; legs.push(s > 0 ? run(outline, a, b) : run(outline, [-b[0], b[1]], [-a[0], a[1]])); } if (s < 0) legs.reverse();
    const flat = legs.flatMap((l) => l.map(stands)), line = smoothed(flat.map((p) => p.at), { sharp: 60 }), joint = legs.length > 1 ? scale(add(stands(legs[0].at(-1)).at, stands(legs[1][0]).at), 0.5) : null;
    const rows = line.map((at, i) => { let best = [Infinity]; flat.forEach((p, k) => { const o = Math.hypot(...minus(p.at, at)); if (o < best[0]) best = [o, k]; }); const near = [-1, 0, 1].map((k) => flat[best[1] + k]).filter(Boolean), w = near.map((p) => 1 / (0.5 + Math.hypot(...minus(p.at, at)))), up = unit(near.reduce((sum, p, k) => add(sum, scale(p.y, w[k])), [0, 0, 0])), t = unit(minus(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])), y = unit(minus(up, scale(t, dot(up, t)))); return { at, x: cross(y, t), y, low: joint && leg < 6 ? 1 + 0.75 * Math.max(0, 1 - Math.hypot(...minus(at, joint)) / 24) ** 0.5 : 1 }; });
    parts.push({ name: `Edging, ${name}, ${n}`, mesh: put(edgingOver(rows, { face: FACE, leg }), { by: MM }), off: null });
  }
  return parts.map(({ off, ...p }) => { const inner = p.name.match(/belt opening (left|right)/), group = inner ? `edging-belt-opening-${inner[1]}` : slug(p.name); if (!inner && off) OFF[group] = off; return { ...p, group, slot: 'Edging, black rubber' }; });
}

// ---- hook-and-loop strips: middle, half length, half width, way (degrees from u) ----
export const TAPE = 2.1; // how high the tape stands
const STRIPS = [
  ['back, across', 'back', [0.5, 492], 63, 13, 0], ['pan, front', 'pan', [2, -361.1], 140, 10.7, 0],
  ...both([(n, s) => [`back, long, ${n}`, 'back', [s * 78, 227], 236, 13, 90 + s * 0.6], (n, s) => [`back, low, ${n}`, 'back', [s * 121, -45.5], 32, 12.5, 0], (n, s) => [`pan, slanting, ${n}`, 'pan', [s * 71.5, -146.5], 58, 12.5, s * 41], (n, s) => [`wing, long, ${n}`, `wing${n}`, [s * 216, 428], 68, 12.5, 90], (n, s) => [`wing, short, ${n}`, `wing${n}`, [s * 216, 276], 29, 12.5, 90], (n, s) => [`ear, ${n}`, `ear${n}`, [s * 350, 380], 43, 12.5, 90]]),
];
const strips = () => STRIPS.map(([name, panel, at, long, wide, way]) => ({ name: `Hook-and-loop, ${name.replace(/ L$/, ' left').replace(/ R$/, ' right')}`, group: `strips-${panel.replace(/L$/, '-left').replace(/R$/, '-right')}`, slot: 'Hook-and-loop tape', mesh: onPanel(panel, strip(at, long, wide, way, FACE + 0.02, FACE + TAPE)) }));

// ---- pads: each to its panel's edges. Where two panels meet at a bend the two pads meet too, in the plane half way between the panels ----
const LIE = FACE + TAPE + 0.06, SCREWS = [[44.9, -212.4], [-44.9, -212.4], [0, -167.5], [0, -257.3]];
// (the height the belts lie at: the back's pad is a little lower at its border and fuller in its middle)
const BACK_HIGH = 23.2, PAN_HIGH = 11, half = (degrees) => Math.tan(degrees * Math.PI / 360), WING = half(45), EAR = half(55), PAN = half(51.255675);
// where, along a panel, the face of the next one would cut its own: how far a pad may come at the height it lies at (a hair short of the other)
const upTo = (edge, tangent) => edge + ROLL[0] / MM * tangent - tangent * (LIE - FACE) - 0.35, fade = (d, over = 34) => Math.max(0, 1 - Math.max(0, d) / over);
// (the few long soft folds of the cloth, as they lie in the photographs, by eye: from, to, depth, half width)
const BACK_FOLDS = [[[182, 520], [70, 372], 2.2, 11], [[-184, 512], [-48, 440], 2, 12], [[-160, 318], [62, 366], 1.9, 16], [[30, 284], [180, 246], 2, 14], [[-184, 222], [-20, 168], 2, 13], [[176, 138], [38, 78], 1.9, 12], [[-74, 92], [44, 34], 1.4, 14], [[-40, 486], [84, 452], 1.6, 15]];
const WING_FOLDS = [[[205, 452], [272, 404], 1.9, 9], [[300, 330], [232, 300], 1.7, 10], [[214, 372], [290, 366], 1.2, 12]];
function pads(sheet) {
  const mirror = (ring, s) => (s > 0 ? ring : ring.map(([u, v]) => [-u, v])), windows = sheet.loops.slice(1).map((l) => l.map(([u, v]) => [u / MM, v / MM])).filter(isWindow);
  const side = upTo(190.5, WING), foot = -upTo(74.2, PAN), inner = 2 * 192.25 - upTo(190.5, WING), panTop = -(2 * 76.19 - upTo(74.2, PAN)), outer = upTo(308.9, EAR), ear0 = 2 * 311.05 - outer; // (the foot of each pad's border at the bends)
  const wing = rounded([[inner, 213, 3], [215.5, 213, 5], [outer, 290.6, 4], [outer, 447, 9], [inner, 487, 6]], 18), ear = rounded([[ear0, 299, 7], [362, 299, 20], [380.5, 321, 20], [380.5, 384, 34], [358, 434, 20], [ear0, 450, 8]], 14);
  // the cloth is turned down at the pan's two openings, by hand: its edge lies a little inside the rubber's and wanders
  const wavy = (ring, k) => { let run = 0; const long = ring.map((p, i) => { const q = ring[(i + 1) % ring.length], at = run; run += Math.hypot(q[0] - p[0], q[1] - p[1]); return at; }), count = Math.round(run / 3.4), even_ = Array.from({ length: count }, (unused, j) => { const x = run * j / count; let i = long.length - 1; while (long[i] > x) i--; const p = ring[i], q = ring[(i + 1) % ring.length], t = (x - long[i]) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; }), soft = Array.from({ length: 7 }).reduce((r) => r.map((p, j) => { const a = r[(j + count - 2) % count], b = r[(j + 2) % count]; return [(p[0] * 2 + a[0] + b[0]) / 4, (p[1] * 2 + a[1] + b[1]) / 4]; }), even_), way = Math.sign(soft.reduce((sum, p, i) => { const q = soft[(i + 1) % count]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0));
    return soft.map((p, j) => { const a = soft[(j + count - 1) % count], b = soft[(j + 1) % count], t = unit([b[0] - a[0], b[1] - a[1]]), w = 2 * Math.PI * j / count, by = 3.8 + 1.1 * Math.sin(5 * w + k) + 0.8 * Math.sin(9 * w + 2.3 * k) + 0.5 * Math.sin(17 * w + k * k); return [p[0] - way * t[1] * by, p[1] + way * t[0] * by]; }); };
  // (the pan's screw heads press up into the foam from below; its top does not show them)
  const bump = (u, v) => 4.9 * SCREWS.reduce((m, [a, b]) => Math.max(m, Math.min(1, Math.max(0, (13 - Math.hypot(u - a, v - b)) / 5))), 0);
  const list = [
    { name: 'Pad, back', group: 'pad-back', mesh: onPanel('back', pad(rounded([[-side, foot, 3], [side, foot, 3], [side, 529, 8], [-side, 529, 8]], 18), [], { base: LIE, high: 18.8, wall: 8.5, round: 27, crown: 5.4, reach: 60, creases: 1.6, seed: 1, step: 7.5, folds: BACK_FOLDS, corners: [[side, 529, -2.36], [-side, 529, -0.79], [side, foot, 2.36], [-side, foot, 0.79]],
      press: (u, v) => 3 * Math.exp(-((u / 75) ** 2) - ((v - 4) / 70) ** 2), // (soft under the buckle and the belts that leave it)
      lean: (u, v) => [-Math.sign(u) * WING * fade(side - Math.abs(u)) * Math.min(1, Math.max(0, (v - 196) / 14)), PAN * fade(v - foot)] })) },
    { name: 'Pad, pan', group: 'pad-pan', mesh: onPanel('pan', pad(rounded([[-189, -379, 5], [189, -379, 5], [189, panTop, 3], [-189, panTop, 3]], 18), windows.map(wavy), { base: LIE, under: bump, bumps: SCREWS.map(([a, b]) => [a, b, 13.5]), high: 10, wall: 4.6, round: 15, crown: 3, reach: 40, creases: 0.85, seed: 2, step: 7, corners: [[189, -379, 2.36], [-189, -379, 0.79]], lean: (u, v) => [0, -PAN * fade(panTop - v)] })) },
  ];
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const name = s > 0 ? 'left' : 'right', flip = (corners) => corners.map(([u, v, on]) => (s > 0 ? [u, v, on] : [-u, v, Math.PI - on])), lean = (f) => (u, v) => { const [a, b] = f(s * u, v); return [s * a, b]; };
    list.push({ name: `Pad, wing, ${name}`, group: `pad-wing-${name}`, mesh: onPanel(`wing${n}`, pad(mirror(wing, s), [], { base: LIE, high: 16, wall: 8, round: 21, crown: 4, reach: 40, creases: 1.5, seed: 3 + s, step: 6.5, folds: WING_FOLDS.map(([[a, b], [c, d], ...own]) => [[s * a, b], [s * c, d], ...own]), corners: flip([[inner, 487, -0.9], [outer, 447, -2.3], [215.5, 213, 1.4]]), lean: lean((u) => [WING * fade(u - inner) - EAR * fade(outer - u), 0]) })) });
    list.push({ name: `Pad, ear, ${name}`, group: `pad-ear-${name}`, mesh: onPanel(`ear${n}`, pad(mirror(ear, s), [], { base: LIE, high: 20, wall: 8.5, round: 22, crown: 3.5, reach: 20, creases: 1.5, seed: 6 + s, step: 6, corners: flip([[ear0, 450, -0.8], [ear0, 299, 0.8], [374, 304, 2.36], [372, 424, -2.5]]), lean: lean((u) => [EAR * fade(u - ear0, 26), 0]) })) });
  }
  return list.map((p) => ({ ...p, slot: 'Pad, black leather-like cloth', visible: false }));
}

// ---- screws: along w, the underside of the head at 0 ----
function capScrew(shank) {
  const head = 9.5, high = 6.3, hex = hexagon(4.76), grip = 3.4, r = 3.12, pitch = 1.27, knurls = 60, side = (a) => head / 2 - 0.11 * (0.5 + 0.5 * Math.cos(knurls * a)), deep = high - 3.1;
  const threads = Array.from({ length: Math.floor((shank - grip) / pitch) }, (unused, k) => [[r - 0.1, -shank + 0.75 + k * pitch], [r - 0.62, -shank + 0.75 + (k + 0.5) * pitch]]).flat();
  // the shank, and on it the knurled head, its bright bevel and the socket: six flat walls and a flat floor
  const body = lathe([[0, -shank], [r - 0.7, -shank], [r, -shank + 0.7], ...threads, [r, -grip], [r, -0.021], [0, -0.021]], 24, { crease: 30 });
  const top = creased(lathe([[0, -0.02], [head / 2 - 0.3, -0.02], [head / 2 - 0.05, 0.3], [side, 0.35], [side, high - 0.95], [head / 2 - 0.05, high - 0.9], [head / 2 - 0.2, high - 0.45], [head / 2 - 0.6, high], [3.0, high], [hex, high - 0.28], [hex, deep], [0, deep]], 2 * knurls, { crease: 30 }), 24);
  return { screw: join(body, top), floor: lathe([[0, deep + 0.02], [(a) => hex(a) - 0.06, deep + 0.02], [(a) => hex(a) - 0.06, deep + 0.5], [0, deep + 0.5]], 24) };
}
const turnOf = ([x, y, z]) => { // a quaternion from three right-handed ways
  const m = [[x[0], y[0], z[0]], [x[1], y[1], z[1]], [x[2], y[2], z[2]]], t = m[0][0] + m[1][1] + m[2][2]; let q;
  if (t > 0) { const s = 2 * Math.sqrt(t + 1); q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; } else { const i = m[0][0] > m[1][1] ? (m[0][0] > m[2][2] ? 0 : 2) : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = 2 * Math.sqrt(1 + m[i][i] - m[j][j] - m[k][k]); q = [0, 0, 0, (m[k][j] - m[j][k]) / s]; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[k] = (m[k][i] + m[i][k]) / s; }
  const l = Math.hypot(...q); return q.map((v) => v / l);
};
const TAB_SCREWS = [[47, 561.5], [-47, 561.5]];
function screws() {
  const { screw, floor } = capScrew(17), small = (mesh) => put(mesh, { by: MM }), one = small(screw), dark = small(floor), at = (panel, [u, v], up = 0) => { const [x, y, z, o] = places.get(panel); return { at: [0, 1, 2].map((k) => o[k] + MM * (x[k] * u + y[k] * v + z[k] * (FACE + 0.02 + up))), turn: turnOf([x, y, z]) }; };
  const ring = solid(prism(circle([0, 0], 8.2, 48), [circle([0, 0], 3.6, 24)], 0, 1.1, { soften: 0.35 })), washer = small({ ...ring, uv: Array.from({ length: ring.position.length / 3 }, (unused, i) => [ring.position[3 * i], ring.position[3 * i + 1]]).flat() });
  const set = (name, group, panel, p, up) => [{ name, group, mesh: one, ...at(panel, p, up) }, { name: `${name}, inside its socket`, group, slot: 'Screw, inside its socket', mesh: dark, ...at(panel, p, up) }];
  return [...SCREWS.flatMap((p, k) => set(`Pan screw ${k + 1}`, 'screws-pan', 'pan', p)), ...TAB_SCREWS.flatMap((p, k) => [...set(`Head tab screw ${k + 1}`, 'screws-head', 'head', p, 1.12), { name: `Head tab washer ${k + 1}`, group: 'screws-head', slot: 'Washer, worn zinc', mesh: washer, ...at('head', p) }])].map((s) => ({ slot: 'Screw, black oxide', ...s }));
}

// ---- the frame's pieces the seat sits on (short stubs, open ends cut square) ----
const TUBE = 12.7, WALL = 1.65;
// a length of round tube between two points; the ends named in `open` show the wall
function pipe(a, b, r = TUBE, { open = [true, true] } = {}) {
  const z = unit(minus(b, a)), x = unit(cross(Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], z)), y = cross(z, x), l = Math.hypot(...minus(b, a)), deep = 26, i = r - WALL;
  const loop = [[r, 0], [r, l]]; if (open[1]) loop.push([i, l], [i, l - deep], [0, l - deep]); else loop.push([0, l]); if (open[0]) loop.push([0, deep], [i, deep], [i, 0]); else loop.push([0, 0]);
  return put(lathe(loop, 36, { crease: 20 }), { origin: a, x, y, z });
}
// The ring where such a tube was cut, bright.
function cutEnd(a, b, r = TUBE) { const z = unit(minus(b, a)), x = unit(cross(Math.abs(z[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], z)); return put(lathe([[r - WALL, 0], [r, 0], [r, 0.12], [r - WALL, 0.12]], 36), { origin: minus(a, scale(z, 0.1)), x, y: cross(z, x), z }); }
const PLATE = 5, UNDER = -(FACE + 0.02), DISC = [0, -212.4];
export const CROSS = { v: -240, w: UNDER - PLATE - TUBE + 0.4 }; // the tube under the round plate, in the pan's coordinates
export const UPPER = { v: 551.2, w: -5.1 }; // the cross tube behind the head tab, in the back's coordinates
const RAIL = 239, LUG = { u: RAIL, v: -138, w: CROSS.w + 33 }; // the frame's side rails and the lap belts' lugs on them, in the pan's coordinates
function frame() {
  const disc = solid(prism(circle(DISC, 68, 72), SCREWS.map((p) => circle(p, 3.75, 20)), UNDER - PLATE, UNDER, { soften: 0.6 }));
  const legs = [1, -1].map((s) => [[s * 34, -249, CROSS.w], [s * 122, -334, CROSS.w]]), across = [[-172, CROSS.v, CROSS.w], [172, CROSS.v, CROSS.w]], upper = [[-172, UPPER.v, UPPER.w], [172, UPPER.v, UPPER.w]];
  const tab = (u0) => { // 71 wide, its hole on the head tab's screw; its lower corners cut round, standing on the tube
    const c = [u0, 561.5], p = (x, y) => [c[0] + x, c[1] + y], outline = [p(-19.3, 11.3), p(-35.4, -1.2), p(-35.4, -5.4), p(-33, -7.7), p(-26, -8), p(-19.6, -14.2), p(-16.3, -19.8), p(16.3, -19.8), p(19.6, -14.2), p(26, -8), p(33, -7.7), p(35.4, -5.4), p(35.4, -1.2), p(19.3, 11.3)];
    return solid(prism(outline, [circle(c, 4.37, 24)], UNDER - 3.2, UNDER, { soften: 0.4 }));
  };
  const part = (name, group, slot, mesh) => ({ name, group, slot, mesh }), paint = 'Frame, black paint', cut = 'Frame, cut tube end';
  return [
    part('Round plate', 'frame-under', paint, onPanel('pan', disc)),
    part('Cross tube, under', 'frame-under', paint, onPanel('pan', pipe(...across))),
    ...legs.map(([a, b], k) => part(`Slanting tube, ${k ? 'right' : 'left'}`, 'frame-under', paint, onPanel('pan', pipe(a, b, TUBE, { open: [false, true] })))),
    part('Tube ends, under', 'frame-under', cut, onPanel('pan', join(cutEnd(...across), cutEnd(...[...across].reverse()), ...legs.map(([a, b]) => cutEnd(b, a))))),
    part('Cross tube, upper', 'frame-upper', paint, onBack(pipe(...upper))),
    part('Tube ends, upper', 'frame-upper', cut, onBack(join(cutEnd(...upper), cutEnd(...[...upper].reverse())))),
    ...TAB_SCREWS.map(([u], k) => part(`Upper tab, ${k ? 'right' : 'left'}`, 'frame-upper', paint, onPanel('head', tab(u)))),
  ];
}

// The joint of hip and arch, closed: a low bead over it from the lip's edging down the web to the edging of the opening below, and the seam
// under it filled through the sheet. It is the sheet's own metal and runs out into the sheet at both sides: nowhere an edge. As seen in
// photographs, and nothing is said about it. The driver's left one has a few uneven ripples on the lip and is thinner and nearly smooth down
// the web; the right one is a shallow, uneven patch with a small pool on the lip.
function beads(sheet) {
  // the joint's two sides, [arch, hip], each [panel, flat u, v]: across the lip, round its bend, down the web to the opening
  const pairs = [[['archLip', 367.6, -84], ['hipLip', 309.3, 54]], [['archLip', 361, -82.6], ['hipLip', 304.5, 50.9]], [['archLip', 355.7, -81.5], ['hipLip', 299.6, 47.8]], [['arch', 351.4, -80.5], ['hip', 295.3, 45.1]], [['arch', 343, -80.5], ['hip', 290, 38.4]], [['arch', 334.6, -80.5], ['hip', 284.7, 31.7]], [['arch', 326.3, -80.5], ['hip', 279.5, 25.1]]];
  // the driver's face of the sheet as it stands folded, in the back's coordinates, to lay the bead on
  const { position } = foldSheet(sheet, { place: [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]] }), at3 = (i) => [position[3 * i] / MM, position[3 * i + 1] / MM, position[3 * i + 2] / MM];
  const spread = (q) => Math.max(0, 1 - q * q) ** 2, soft = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
  // ripples: [how far along, how high, how wide, how bowed, how much aslant], mm
  const RIPPLES = [[2.2, 0.2, 0.75, 1.3, 0.25], [4.3, 0.15, 0.6, 1.7, -0.2], [7.3, 0.24, 0.95, 1.5, 0.35], [9.4, 0.11, 0.6, 1.2, 0], [12.6, 0.18, 0.9, 1.8, -0.4], [15.1, 0.1, 0.7, 1.2, 0.3], [18.2, 0.17, 0.85, 1.6, 0.2], [20.4, 0.1, 0.65, 1.4, -0.25], [23.5, 0.14, 0.9, 1.7, -0.3], [26.1, 0.07, 0.7, 1.3, 0.2], [29.2, 0.09, 0.9, 1.5, 0.3], [32.4, 0.05, 0.9, 1.4, -0.2]];
  return both([(n, s) => {
    const path = pairs.map((pair) => { const [a, b] = pair.map(([panel, u, v]) => spot(`${panel}${n}`, [s * u, v, FACE])), [na, nb] = pair.map(([panel]) => ways(`${panel}${n}`)[2]); return { at: scale(add(a, b), 0.5), up: unit(add(na, nb)) }; });
    let line = path; for (let pass = 0; pass < 3; pass++) line = [line[0], ...line.slice(1).flatMap((q, i) => [0.25, 0.75].map((t) => ({ at: add(scale(line[i].at, 1 - t), scale(q.at, t)), up: unit(add(scale(line[i].up, 1 - t), scale(q.up, t))) }))), line.at(-1)];
    const long = line.slice(1).map((p, i) => Math.hypot(...minus(p.at, line[i].at))), total = long.reduce((a, b) => a + b, 0), left = s > 0, N = Math.round(total / 0.27);
    const near = []; for (let t = 0; t < sheet.cut; t += 3) if (sheet.face[sheet.index[t]] === 1) { const T = [0, 1, 2].map((k) => at3(sheet.index[t + k])); if (path.some(({ at }) => [0, 1, 2].every((c) => Math.min(...T.map((q) => q[c])) < at[c] + 14 && Math.max(...T.map((q) => q[c])) > at[c] - 14))) near.push(T); }
    // how high the sheet stands over the path's own line there, x across it: the lips lie a little over each other, so the upper one counts, and
    // `base` runs down from its edge, and over the open seam, in a slope
    const cast = ({ at, x, y }, a) => { const o = add(at, scale(x, a)); let best = null; for (const [A, B, C] of near) { const e = minus(B, A), f = minus(C, A), h = cross(y, f), det = dot(e, h); if (det > -1e-7) continue; const g = minus(o, A), u = dot(g, h) / det; if (u < -1e-4 || u > 1.0001) continue; const q = cross(g, e), v = dot(y, q) / det; if (v < -1e-4 || u + v > 1.0001) continue; const w = dot(f, q) / det; if (Math.abs(w) < 5 && (best === null || w > best)) best = w; } return best; };
    const STEP = 0.2, REACH = 55, level = (row) => { // the whole row at once, REACH steps to either side
      const own = Array.from({ length: 2 * REACH + 1 }, (unused, i) => cast(row, (i - REACH) * STEP)), over = own.map((h, i) => {
        let top = null; for (let o = -20; o <= 20; o++) { const w = own[i + o]; if (w !== null && w !== undefined) top = Math.max(top ?? -9, w - 0.6 * STEP * Math.abs(o)); }
        if (h === null) { const [p, q] = [-1, 1].map((way) => { for (let k = 1; k < 12; k++) if ((own[i + way * k] ?? null) !== null) return [k, own[i + way * k]]; return null; }); if (p && q) top = Math.max(top, (p[1] * q[0] + q[1] * p[0]) / (p[0] + q[0])); }
        return top ?? 0; });
      return over.map((h, i) => { let sum = 0, all = 0; for (let o = -6; o <= 6; o++) if (over[i + o] !== undefined) { const w = 1 - (o / 7) ** 2; sum += w * over[i + o]; all += w; } return sum / all; });
    };
    const base = (row, a) => { row.level ??= level(row); const x = Math.max(0, Math.min(2 * REACH - 1e-6, a / STEP + REACH)), i = Math.floor(x); return row.level[i] * (1 - x + i) + row.level[i + 1] * (x - i); };
    const spotAt = (d) => { d = Math.max(0, Math.min(total, d)); let i = 0; while (i < long.length - 1 && d > long[i]) d -= long[i++]; const t = Math.min(1, d / long[i]); return { at: add(scale(line[i].at, 1 - t), scale(line[i + 1].at, t)), up: unit(add(scale(line[i].up, 1 - t), scale(line[i + 1].up, t))) }; };
    const crown = Array.from({ length: 27 }, (unused, k) => [1 - 2 * k / 26, 0.6, true]), under = [[0.42, -0.05], [0.42, -2 * FACE + 0.05], [1.9, -2 * FACE - 0.03], [1.2, -2 * FACE - 0.4], [0, -2 * FACE - 0.55]], root = [...under, ...under.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
    const rows = Array.from({ length: N + 1 }, (unused, k) => { const x = total * k / N, { at, up } = spotAt(x), way = unit(minus(spotAt(x + 0.8).at, spotAt(x - 0.8).at)), y = unit(minus(up, scale(way, dot(up, way)))); return { d: x, at, x: cross(y, way), y }; });
    const shape = ([q, h, high], row) => { // (a point of the crown says how far across it is; its height is made here)
      const { d } = row, start = soft((d + 0.6) / 3.4), end = 1 - 0.9 * soft((d - total + 11.5) / 5); if (!high) return [q, h === -0.05 ? Math.min(h, base(row, q) - 0.1) : h];
      const down = soft((d - 9) / 16), wide = (left ? 4.1 - 1.1 * down + 0.3 * Math.sin(0.55 * d + 0.7 * Math.sign(q)) : 6.6 - 1.6 * down + 0.7 * Math.sin(0.33 * d + 1.1 * Math.sign(q) + 1)) * (0.45 + 0.55 * start) * (0.55 + 0.45 * end);
      let up = left ? 0.5 - 0.22 * down : 0.4 - 0.2 * down;
      if (left) for (const [c, much, w, bow, lean] of RIPPLES) { const t = (d + bow * q * q + lean * q - c) / w; up += much * Math.exp(-t * t) - 0.5 * much * Math.exp(-((t - 1.6) ** 2)); }
      else { const r = Math.hypot(d - 6.2, 0.9 * q * wide - 0.8); up += 0.16 * Math.exp(-((r / 6) ** 2)) * Math.cos(2 * Math.PI * r / 2.7) + 0.10 * Math.sin(0.42 * d + 1.7 * q) * Math.cos(1.9 * q - 0.2 * d + 0.5) + 0.05 * Math.sin(0.95 * d - 2.4 * q); }
      return [q * wide, base(row, q * wide) + 0.012 + start * end * Math.max(0.05, up) * spread(q)];
    };
    const mesh = creased(sweep(rows, [...crown, ...root.map(([x, y]) => [-x, y])], { shape, crease: 180 }), 52);
    return { name: `Hip bead, ${s > 0 ? 'left' : 'right'}`, group: 'hip-bead', slot: 'Aluminium bead', mesh: onBack(mesh) };
  }]);
}
// The pale raw edge of the cloth that shows where a wing's pad lies against the back's.
function rawEdges() {
  return both([(n, s) => { const u = 2 * 192.25 - upTo(190.5, WING), rows = Array.from({ length: 41 }, (unused, k) => { const t = k / 40; return { at: [s * (u + 5.35 + 0.35 * Math.sin(9 * t + s)), 222 + 256 * t, LIE + 13.3 + 0.5 * Math.sin(14 * t + 2 * s) + 0.3 * Math.sin(31 * t)], x: [0.924, 0, 0.383 * s].map((v, c) => (c ? v : v)), y: [-0.383 * s, 0, 0.924] }; });
    return { name: `Pad, raw edge, ${s > 0 ? 'left' : 'right'}`, group: `pad-wing-${s > 0 ? 'left' : 'right'}`, slot: 'Pad, raw edge of the cloth', visible: false, mesh: onPanel(`wing${n}`, sweep(rows.map((r) => ({ ...r, x: scale(r.x, -1) })), [[-0.35, -1.3], [0.35, -1.3], [0.35, 1.3], [-0.35, 1.3]], { crease: 30 })) }; }]);
}

export function parts() {
  const { sheet, faces, edges } = sheetPoints();
  return [
    { name: 'Seat sheet', group: 'seat', slot: 'Aluminium sheet', mesh: faces },
    { name: 'Seat cut edges', group: 'seat', slot: 'Aluminium cut edge', mesh: edges },
    ...beads(sheet), ...edgings(sheet), ...strips(), ...screws(), ...frame(), ...pads(sheet), ...rawEdges(),
    ...harness({ spot, ways, FACE, LIE, BACK_TOP: LIE + BACK_HIGH, PAN_TOP: LIE + PAN_HIGH, TUBE, UPPER, CROSS, RAIL, LUG, pipe, cutEnd }).map((p) => ({ ...p, mesh: onBack(p.mesh), visible: false })),
  ];
}

// ---- the model's own movement: it opens, every part along the way it really comes off, and closes again (README.md) ----
// OPEN: where a group goes, in legs: { by (the model's units), late, span }: `late` and `span` are shares of the whole way.
const go = (way, mm) => { const [x, y, z] = places.get('back'); return [0, 1, 2].map((k) => MM * mm * (x[k] * way[0] + y[k] * way[1] + z[k] * way[2])); }, out = (panel) => ways(panel)[2], toward = (s, a, b) => unit([s * a, 0, b]);
const leg = (way, mm, late = 0, span = 0.45) => Object.freeze({ by: Object.freeze(go(way, mm)), late, span });
// (two pieces of edging whose ways cross go one after the other: these later, and how far. Those round the belts' openings and the two that
// run over each hip's joint stay on: they come off one bent end after the other, not in one piece)
const SECOND = { 'back-top': 30, 'wing-lower-edge': 30, 'back-side': 30 };
function open() {
  const all = {
    // (where two pads meet, their sides lean against each other: ears and wings go first, then the back's, up along the plane between it and the pan's)
    'pad-back': [leg(unit([0, 0.5, 1]), 150, 0.42, 0.45)], 'pad-pan': [leg(out('pan'), 115, 0.5)], ...Object.fromEntries([['left', 1], ['right', -1]].flatMap(([n, s]) => [[`pad-wing-${n}`, [leg(toward(-s, 0.28, 0.96), 176, 0.18, 0.45)]], [`pad-ear-${n}`, [leg(toward(-s, 0.47, 0.88), 232, 0, 0.45)]],
      [`strips-wing-${n}`, [leg(out(s > 0 ? 'wingL' : 'wingR'), 50, 0.5)]], [`strips-ear-${n}`, [leg(out(s > 0 ? 'earL' : 'earR'), 45, 0.55)]]])),
    'strips-back': [leg([0, 0, 1], 50, 0.55)], 'strips-pan': [leg(out('pan'), 34, 0.55)], 'screws-pan': [leg(out('pan'), 72, 0.55)], 'screws-head': [leg(out('head'), 72, 0.55)],
    'frame-under': [leg(scale(out('pan'), -1), 92, 0.55)], 'frame-upper': [leg(scale(out('head'), -1), 110, 0.3, 0.35)],
  };
  edgings(seatSheet({ round: 72, step: 5, across: 8 }));
  for (const [group, off] of Object.entries(OFF)) {
    const kind = Object.keys(SECOND).find((k) => group.includes(k)); all[group] = [kind ? leg(off, SECOND[kind], 0.55, 0.4) : leg(off, 30, 0.12, 0.4)];
  }
  return all;
}
export const OPEN = Object.freeze(open());
const eased = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * u * (u * (6 * u - 15) + 10); };
// How far open the model is, 0 to 1, at a share of its movement: it opens, stands open a while, and closes the same way.
export const share = (t) => Math.min(1, Math.max(0, t < 0.5 ? (t - 0.04) / 0.36 : (0.96 - t) / 0.36));
export const placeAt = (group, opened) => { const legs = OPEN[group]; return legs ? legs.reduce((sum, { by, late, span }) => { const u = eased((opened - late) / span); return sum.map((v, k) => v + by[k] * u); }, [0, 0, 0]) : null; };
export const MOTION = Object.freeze({ samples: 121, places: (group) => (OPEN[group] ? (t) => placeAt(group, share(t)) : null) });
export const PROVENANCE = Object.freeze({
  pipeline: 'tools/seat-mk7-20261224/build.mjs', made: '2026-12-24',
  fromCad: ['the sheet: its panels, outline, openings and bends (not how thick it is drawn)', 'the round plate, the tubes under the pan and the cross tube behind the head tab, with its two tabs'],
  fromTheOwner: ['5052-H32 aluminium', 'cut out completely with a plasma cutter, then bent on a sheet metal bender'],
  fromPhotographs: ['the formed rims of fourteen holes, and the closed joint at each hip with its bead', 'edging and hook-and-loop strips: where they run and where they stop', 'six pads: where each ends, that they meet, their folds and creases', 'the harness: six straps, buckle, latch plates, slides, adjusters, the patch sewn on each shoulder belt, the coarse pads under the lap belts, the lap belts’ end plates, lugs and bolts', 'the head tab’s two screws and washers, the pan’s fourth screw', 'every finish'],
  schematic: ['sizes and places of everything read from photographs, by eye', 'how thick the sheet is drawn: a choice for showing', 'how full the pads are and where each single crease is', 'the way the belts lie and how long their loose ends are', 'the frame’s side rails and where the lugs stand on them', 'the length, width and ripple of the beads', 'the movement: it is for showing'],
  leftOut: ['the small tabs at the ends of the lips', 'names, labels and lettering on bought parts', 'the rest of the car'],
});
// The published model's own view, unchanged.
export const CAMERA = Object.freeze({ type: 'orthographic', position: [-8.406200408935547, -6.077800273895264, 7.0222673416137695], target: [-0.01738739013671875, -0.019215106964111328, 0.9636826515197754], up: [0.4096032381057739, 0.29582446813583374, 0.8629676103591919], orthoScale: 5.512909889221191, sensorFit: 'HORIZONTAL', fov: 39.597755335771296, aspect: 1.4988290398126465 });
// The room the model needs as it stands, and the room its picture is framed for: the published model's (its blank, unfolded, with the
// seat), so that the seat is as large on the page as it was. Opened, this one stays inside that picture (check.mjs).
export const FRAMED = Object.freeze({ min: Object.freeze([-1.4051573276519775, -1.5048030614852905, 0.005499999970197678]), max: Object.freeze([2.364098072052002, 1.5048030614852905, 1.9784873723983765]) });
export function bounds(list) {
  const still = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }, whole = ({ min, max }) => ({ min: [...min], max: [...max], center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
  for (const { mesh, at = [0, 0, 0], turn = [0, 0, 0, 1], visible = true } of list) if (visible) { const { position } = put(mesh, { origin: at, ...axesOf(turn) }); for (let i = 0; i < position.length; i++) { const k = i % 3, v = position[i]; if (v < still.min[k]) still.min[k] = v; if (v > still.max[k]) still.max[k] = v; } }
  return { initial: whole(still), motion: whole(FRAMED) };
}
export const axesOf = ([x, y, z, w]) => ({ x: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], y: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], z: [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)] });
