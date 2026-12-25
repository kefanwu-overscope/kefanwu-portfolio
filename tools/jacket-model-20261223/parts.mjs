// The jA/Cket cooling module, made from numbers. Lengths in millimetres, axes as in the CAD: X right, Y up, Z out of the board.
// What each number comes from (CAD, simplified, schematic) is in README.md. No file access here: build.mjs writes the packages,
// check.mjs tests them, and a page can import `modulePaths` for the water and air lines.
import { Part, FLAT, FRONT, SIDE, frame, at, into, add, sub, mul, dot, unit, cross, circle, rect, rounded, route, cut, pathLength } from './solids.mjs';

// ---- numbers from the CAD ----
export const BOARD = { x: [-130, 140], y: [-140, 190], z: [-6.985, -0.635] };
export const BLOCK = { x: [-120, 0], z: [11.825, 131.825], base: [88.9, 98.9], cover: [98.9, 108.9], floor: 4, grooveDepth: 1.9, grooveWidth: 3.2, grooveSquare: 102, grooveCorner: 8 };
// The shop drawing's own coordinates (x along the CAD's Z, y along its X, from one corner of the 120 mm square).
export const DRAWING = {
  ports: [[60, 20], [60, 100]], portRadius: 5.9, headers: { x: [15, 105], y: [[15, 25], [95, 105]] }, channels: { count: 16, first: 18.75, pitch: 5.5, width: 3, depth: 6 },
  coverHoles: [[32, 4], [60, 4], [88, 4], [116, 32], [116, 60], [116, 88], [88, 116], [60, 116], [32, 116], [4, 88], [4, 60], [4, 32]], corners: [[6, 6], [114, 6], [114, 114], [6, 114]],
};
const THREAD = { inner: 5.72, outer: 6.58, pitch: 1.337 }; // G1/4, as the shop drawing calls for
export const PELTIER = { size: 40, y: [85, 88.9], places: [[-39, 92.825], [-39, 50.825], [-81, 92.825], [-81, 50.825]] };
export const HOSE = { outside: 6, bore: 4, bend: { radiatorToPump: 35, pumpToBlock: 25, blockToRadiator: 25 }, overBarb: 15 };
const block = ([x, y]) => [BLOCK.z[0] + x, BLOCK.x[0] + y]; // drawing -> (Z, X), the FLAT frame's own axes

// The two arrangements: the final one, and the earlier, wider one (only for the size comparison).
export const LAYOUTS = {
  compact: { board: [-130, 140], right: 0, pump: 0, fan: 'below' },
  earlier: { board: [-130, 200], right: 65, pump: 70, fan: 'beside' },
};

// ---- hose centre lines, in the direction the water runs ----
export function hoseCorners(layout = 'compact') {
  const { right: r, pump: p } = LAYOUTS[layout], top = layout === 'compact' ? [30.53, 80.76, 39.56] : [80.5, 97, 105];
  return {
    radiatorToPump: [[76 + r, 146.5, 101.825], [10 + p, 146.5, 101.825], [10 + p, 146.5, 43.825]],
    pumpToBlock: [[-9.7 + p, 146.5, 33.825], [-50 + p, 146.5, 33.825], [-50 + p, 184, 71.825], [-100, 184, 71.825], [-100, 122.9, 71.825]],
    blockToRadiator: [[-20, 122.9, 71.825], [-20, 168, 71.825], [top[0], 168, top[1]], [top[2], 146.5, 41.825], [76 + r, 146.5, 41.825]],
  };
}
export const hosePath = (key, layout = 'compact', step = 9) => route(hoseCorners(layout)[key], layout === 'compact' ? HOSE.bend[key] : 25, step);

// The lines the water and the cold air follow: direction only, not a computed flow. Water inside the block runs in through the port
// at X = -100, along the header, through all 16 channels at once and out at X = -20; `channels` lists the channel centre lines.
export function modulePaths(layout = 'compact') {
  const z = (x) => BLOCK.z[0] + x, y = 95.9, { count, first, pitch } = DRAWING.channels, mid = z(60);
  return {
    water: {
      radiatorToPump: hosePath('radiatorToPump', layout, 6), pumpToBlock: hosePath('pumpToBlock', layout, 6), blockToRadiator: hosePath('blockToRadiator', layout, 6),
      portIn: [[-100, 122.9, mid], [-100, y, mid]], headerIn: [[-100, y, z(15)], [-100, y, z(105)]], headerOut: [[-20, y, z(15)], [-20, y, z(105)]], portOut: [[-20, y, mid], [-20, 122.9, mid]],
      channels: Array.from({ length: count }, (unused, i) => [[-100, y, z(first + i * pitch)], [-20, y, z(first + i * pitch)]]),
    },
    air: layout === 'compact' ? { cold: route([[-30, -24, mid], [-30, 25, mid], [8.5, 25, mid], [8.5, 64, mid], [-60, 64, mid], [-182, 62.6, mid]], 11, 9) } : {},
  };
}

// A smooth line through points (Catmull-Rom), n steps from each to the next.
const smooth = (P, n) => P.slice(1).flatMap((b, i) => { const a = P[i], p = P[i - 1] || a, q = P[i + 2] || b; return Array.from({ length: n }, (unused, k) => { const t = (k + 1) / n; return [0, 1, 2].map((c) => 0.5 * (2 * a[c] + (b[c] - p[c]) * t + (2 * p[c] - 5 * a[c] + 4 * b[c] - q[c]) * t * t + (3 * a[c] - p[c] - 3 * b[c] + q[c]) * t * t * t)); }); }).reduce((out, p) => (out.push(p), out), [P[0]]);

// ---- small hardware ----
// A socket head cap screw along F.w, its head's seat at the origin, the shank running down to -L. Shank without a thread.
function screw(part, slot, F, d, L, { washer = 0, shank = d * 0.46 } = {}) {
  const r = d * (d > 3.5 ? 0.875 : 0.917), k = d, s = d * 0.48, sides = 18;
  part.turned(slot, F, [[0, -L], [shank * 0.7, -L], [shank, -L + shank * 0.3], [shank, 0], [0, 0]], { sides: 10 });
  const hex = Array.from({ length: 6 }, (unused, i) => [s * Math.cos(i * Math.PI / 3), s * Math.sin(i * Math.PI / 3)]), rim = circle(0, 0, r * 0.86, sides);
  part.turned(slot, F, [[0, 0], [r, 0], [r, k * 0.88], [r * 0.86, k]], { sides });
  part.cap(slot, F, rim, [[...hex].reverse()], k, true); part.skirt(slot, F, [...hex].reverse(), k * 0.45, [...hex].reverse(), k, 5); part.cap(slot, F, hex, [], k * 0.45, true);
  if (washer) part.turned(slot, { ...F, o: at(F, 0, 0, -washer) }, [[shank * 0.99, 0], [d * 1.17, 0], [d * 1.17, washer], [shank * 0.99, washer]], { sides, ring: true });
  return part;
}
function nut(part, slot, F, d, washer) {
  const flat = d * 0.9167, hex = Array.from({ length: 6 }, (unused, i) => [flat / Math.cos(Math.PI / 6) * Math.cos(i * Math.PI / 3), flat / Math.cos(Math.PI / 6) * Math.sin(i * Math.PI / 3)]);
  part.turned(slot, F, [[d * 0.5, 0], [d * washer, 0], [d * washer, 0.8], [d * 0.5, 0.8]], { sides: 18, ring: true });
  return part.plate(slot, F, hex, [circle(0, 0, d * 0.5, 10)], 0.8, 0.8 + d * 0.8, { breakTop: 0.3 });
}
const up = (x, y, z) => frame([x, y, z], [0, 0, 1], [1, 0, 0]), down = (x, y, z) => frame([x, y, z], [1, 0, 0], [0, 0, 1]);
const out = (x, y, z) => frame([x, y, z], [1, 0, 0], [0, 1, 0]), back = (x, y, z) => frame([x, y, z], [0, 1, 0], [1, 0, 0]);
const left = (x, y, z) => frame([x, y, z], [0, 0, 1], [0, 1, 0]), right = (x, y, z) => frame([x, y, z], [0, 1, 0], [0, 0, 1]);

// ---- the waterblock ----
// threads: the ports' G1/4 threads, for the close view (figure 3): ridges at the thread's pitch and depth, rings and not a helix.
function waterblockCover({ threads = false } = {}) {
  const [z, x] = [BLOCK.z, BLOCK.x], [y0, y1] = [BLOCK.cover[0] + 0.04, BLOCK.cover[1]], { inner, outer, pitch } = THREAD, holes = [...DRAWING.ports.map((p) => circle(...block(p), threads ? outer + 0.02 : DRAWING.portRadius, threads ? 64 : 32)), ...DRAWING.coverHoles.map((p) => circle(...block(p), 1.7, 14))];
  const p = new Part().plate({ top: 'aluminumMilled', side: 'aluminumEdge', hole: 'aluminumEdge' }, FLAT, rect(z[0], x[0], z[1], x[1]), holes, y0, y1, { breakTop: 0.35, breakBottom: 0.25, holeBreak: 0.4 });
  if (threads) for (const [b, a] of DRAWING.ports.map(block)) for (let y = y1 - 1.1; y - pitch / 2 > y0; y -= pitch) p.turned('aluminumThread', { ...FLAT, o: [a, y, b] }, [[outer, pitch / 2 - 0.09], [inner, 0.09], [inner, -0.09], [outer, 0.09 - pitch / 2]].reverse(), { sides: 64, ring: true, crease: 5 });
  return p;
}
// The pocket the water runs in: two headers joined by the sixteen channels, as one outline with fifteen islands.
export function waterPocket() {
  const { headers: { x: [a, b], y: [[c, d], [e, f]] }, channels: { count, first, pitch, width } } = DRAWING, lane = (i) => first + i * pitch;
  const outside = [[a, c], [b, c], [b, d], [lane(count - 1) + width / 2, d], [lane(count - 1) + width / 2, e], [b, e], [b, f], [a, f], [a, e], [lane(0) - width / 2, e], [lane(0) - width / 2, d], [a, d]];
  const islands = Array.from({ length: count - 1 }, (unused, i) => rect(lane(i) + width / 2, d, lane(i + 1) - width / 2, e));
  return { outside: outside.map(block), islands: islands.map((p) => p.map(block)) };
}
const groove = (offset, n = 8) => { const h = BLOCK.grooveSquare / 2 + offset, [a, b] = block([60, 60]); return rounded(a - h, b - h, a + h, b + h, BLOCK.grooveCorner + offset, n); };
function waterblockBase() {
  const p = new Part(), square = rect(BLOCK.z[0], BLOCK.x[0], BLOCK.z[1], BLOCK.x[1]), [y0, y1] = BLOCK.base, floor = y0 + BLOCK.floor, groovefloor = y1 - BLOCK.grooveDepth;
  const faces = { top: 'aluminumMilled', side: 'aluminumEdge', hole: 'aluminumEdge' }, pocketFaces = { top: 'aluminumMilled', side: 'aluminumMilled', hole: 'aluminumMilled' };
  const corners = DRAWING.corners.map((q) => circle(...block(q), 2.05, 14)), threads = DRAWING.coverHoles.map((q) => circle(...block(q), 1.55, 12)), { outside, islands } = waterPocket(), w = BLOCK.grooveWidth / 2;
  // The channels' floor and the groove have slots of their own, darker: less light gets down there, and the page draws no such shade.
  p.plate({ ...faces, top: 'aluminumFloor' }, FLAT, square, corners, y0, floor, { breakBottom: 0.25 });
  p.plate({ ...faces, top: 'aluminumGroove', hole: 'aluminumMilled' }, FLAT, square, [...corners, ...threads, outside], floor, groovefloor);
  p.plate({ ...faces, hole: [...threads.map(() => 'aluminumEdge'), 'aluminumGroove'] }, FLAT, square, [...threads, groove(w)], groovefloor, y1, { breakTop: 0.3 });
  p.plate({ ...pocketFaces, side: 'aluminumGroove' }, FLAT, groove(-w), [outside], groovefloor, y1);
  for (const q of islands) p.plate(pocketFaces, FLAT, q, [], floor, y1);
  return p;
}
// The O-ring: `free` is the ring as it comes, round (120 mm inside, 2.5 mm thick); `seated` lies in the groove, pressed to its depth.
export function oRing(shape = 'seated') {
  if (shape === 'free') { const n = 180, r = 1.25; return new Part().turned('rubber', { ...FLAT, o: [-60, 98.9, 71.825] }, Array.from({ length: 12 }, (unused, i) => [61.25 + r * Math.cos(i * Math.PI / 6 + 0.26), r * Math.sin(i * Math.PI / 6 + 0.26)]), { sides: n, ring: true, crease: 60 }); }
  const section = [[-1.3, 0.5], [-0.75, 0.06], [0.75, 0.06], [1.3, 0.5], [1.3, 1.35], [0.75, 1.82], [-0.75, 1.82], [-1.3, 1.35]], y = BLOCK.base[1] - BLOCK.grooveDepth, rings = section.map(([o]) => groove(o, 7)), p = new Part(), n = rings[0].length;
  const G = Array.from({ length: n + 1 }, (unused, i) => [...section, section[0]].map(([o, h], k) => at(FLAT, ...rings[k % section.length][i % n], y + h)));
  return p.grid('rubber', G);
}
function peltier([x, z]) {
  const p = new Part(), h = PELTIER.size / 2, [y0, y1] = [PELTIER.y[0] + 0.04, PELTIER.y[1] - 0.04], t = 0.85, face = (a, b) => rect(z - h + a, x - h + a, z + h - a, x + h - a);
  p.plate('ceramic', FLAT, face(0), [], y0, y0 + t, { breakTop: 0.12, breakBottom: 0.12 }); p.plate('ceramic', FLAT, face(0), [], y1 - t, y1, { breakTop: 0.12, breakBottom: 0.12 });
  p.plate('peltierCore', FLAT, face(3.2), [], y0 + t, y1 - t);
  // The pellets at the rim, the only ones that can be seen.
  const n = 13, g = (2 * h - 3) / n; for (let i = 0; i <= n; i++) for (const [a, b] of [[-h + 1.5 + i * g, -h + 1.5], [-h + 1.5 + i * g, h - 1.5], ...(i && i < n ? [[-h + 1.5, -h + 1.5 + i * g], [h - 1.5, -h + 1.5 + i * g]] : [])]) p.plate('pellet', FLAT, rect(z + a - 0.7, x + b - 0.7, z + a + 0.7, x + b + 0.7), [], y0 + t, y1 - t);
  return p;
}
// Two short leads for each module: out of the gap between its plates to the edge of the stack, where they end. Their way on is not drawn.
function leads([x, z], slot) {
  const s = z > 71 ? 1 : -1, red = slot === 'wireRed', from = z + s * (PELTIER.size / 2 - 0.4), to = (s > 0 ? BLOCK.z[1] : BLOCK.z[0]) + s * (red ? 3.4 : 2.2), side = red ? -1 : 1, bend = [0, 0.6, 1.9, 3.1, 3.2, 2.2];
  return new Part().bar(slot, smooth(bend.map((d, i) => { const t = i / (bend.length - 1); return [x + side * (3 + d), 86.95 - 0.55 * t * t * t, from + (to - from) * t]; }), 3), 0.55, { sides: 8 });
}

// ---- the cold side ----
function heatsink() {
  const p = new Part(), [x, z] = [BLOCK.x, BLOCK.z], square = rect(z[0], x[0], z[1], x[1]), corners = DRAWING.corners.map((q) => circle(...block(q), 2.2, 14)), threads = SPACERS.map(([a, b]) => circle(b, a, 1.55, 12));
  p.plate('heatsink', FLAT, square, [...corners, ...threads], 79, 83, { breakBottom: 0.3 }); p.plate('heatsink', FLAT, square, corners, 83, 84.98, { breakTop: 0.3 });
  // The fins' ends have a slot of their own, a little lighter, so that the eleven can be told apart.
  for (let i = 0; i < 11; i++) { const a = 21.825 + 9.7 * i; p.plate({ top: 'finEnd', side: 'heatsink' }, SIDE, rect(49.06, a + (i ? 0 : 0.06), 79, a + (i < 10 ? 3 : 2.94)), [], -110, -10); }
  return p;
}
const SPACERS = [[-22, 127.825], [-98, 127.825], [-22, 15.825], [-98, 15.825]];
// Rails, spacers and screws under the heatsink, as the CAD has them.
const coldheadRail = (x) => new Part().sheet('sheetBracket', { o: [x, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, [[72, 0.635], [44.17, 0.635], [44.17, 131.825]], 2.54, 5.27, [-12.5, 12.5], [{ leg: 0, s: 6, w: 0, r: 1.7 }, { leg: 0, s: 16, w: 0, r: 1.7 }, { leg: 1, s: 15.19, w: 0, r: 1.7 }, { leg: 1, s: 127.19, w: 0, r: 1.7 }]);
function coldheadClamps() {
  const p = new Part();
  for (const [x, z] of SPACERS) { p.turned('spacer', { ...FLAT, o: [x, 45.48, z] }, [[1.6, 0], [4, 0], [4, 33.48], [1.6, 33.48]], { sides: 16, ring: true }); screw(p, 'screwBlack', down(x, 42.36, z), 3, 39.5, { washer: 0.5 }); }
  return p;
}
function heatsinkScrews() { const p = new Part(); for (const q of DRAWING.corners) { const [z, x] = block(q); screw(p, 'screwBlack', down(x, 78.96, z), 4, 15.9); } return p; }

const DUCT = { z: [18.825, 124.825], wall: 3, fan: [-30, 71.825], opening: 43 };
const FAN_HOLES = [[-71.25, 30.575], [11.25, 30.575], [-71.25, 113.075], [11.25, 113.075]];
function duct() {
  const p = new Part(), [a, b] = DUCT.z, s = 'printBlack', mid = [a + 3, b - 3];
  const lower = [[-112, 10], [20, 10], [20, 82.2], [0.2, 82.2], [0.2, 46], [-8.4, 46], [-8.4, 40], [-112, 40]];
  for (const [z0, z1, face] of [[a, mid[0], -1], [mid[1], b, 1]]) {
    p.plate(s, FRONT, lower, [], z0, z1);
    // The upper wall, with a round relief for each spacer and one for each screw head at its top edge.
    const outer = face > 0 ? z1 : z0, inner = face > 0 ? z0 : z1, half = Math.acos(3 / 4.2);
    const notch = (x) => Array.from({ length: 9 }, (unused, i) => { const t = half * (i / 4 - 1); return [outer + face * (3 - 4.2 * Math.cos(t)), x + 4.2 * Math.sin(t)]; }), spacers = [-98, -22].flatMap(notch);
    const heads = [[outer, -9.7], [outer - face * 2.75, -9.7], [outer - face * 2.75, -2.3], [outer, -2.3]];
    p.plate(s, FLAT, [[outer, -110], ...spacers, [outer, 0.2], [inner, 0.2], [inner, -110]], [], 46, 74.8);
    p.plate(s, FLAT, [[outer, -110], ...spacers, ...heads, [outer, 0.2], [inner, 0.2], [inner, -110]], [], 74.8, 78.8);
  }
  // Between the walls: floor, end wall, the ceiling of the lower chamber, the tray under the fins, the right-hand side, the guide vane.
  p.plate(s, FRONT, [[-112, 10], [-76, 10], [-76, 13], [-109, 13], [-109, 37], [-5.4, 37], [-5.4, 49], [-110, 49], [-110, 46], [-8.4, 46], [-8.4, 40], [-112, 40]], [], mid[0], mid[1]);
  p.plate(s, FRONT, [[16, 10], [20, 10], [20, 82.2], [0.2, 82.2], [0.2, 79.2], [17, 79.2], [17, 13], [16, 13]], [], mid[0], mid[1]);
  p.plate(s, FLAT, rect(mid[0], -76, mid[1], 16), [circle(DUCT.fan[1], DUCT.fan[0], DUCT.opening, 48), ...FAN_HOLES.map(([x, z]) => circle(z, x, 1.7, 12))], 10, 13);
  const vane = [...Array.from({ length: 9 }, (unused, i) => [8, i * Math.PI / 16]), ...Array.from({ length: 9 }, (unused, i) => [10.4, (8 - i) * Math.PI / 16])].map(([r, t]) => [-2 + r * Math.cos(t), 55 + r * Math.sin(t)]);
  p.plate(s, FRONT, vane, [], mid[0], mid[1]);
  return p;
}
// The outlet: a flat throat that opens into a round mouth. As in the CAD, each corner runs out along its own ray to the circle, and
// equal steps along a side become equal steps of angle between two corners; the skins have the same lines from end to end.
const ROUND = [62.585, 71.825], AROUND = [34, 8, 34, 8];
function ring([y0, z0, y1, z1], r) {
  const corner = [[y1, z0], [y1, z1], [y0, z1], [y0, z0]], angle = (p) => Math.atan2(p[1] - ROUND[1], p[0] - ROUND[0]);
  return corner.map((p, i) => { const q = corner[(i + 1) % 4], from = angle(p), wide = (angle(q) - from + 2 * Math.PI) % (2 * Math.PI); return Array.from({ length: AROUND[i] + 1 }, (unused, k) => { const t = k / AROUND[i], a = from + t * wide; return { flat: [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], round: [ROUND[0] + r * Math.cos(a), ROUND[1] + r * Math.sin(a)] }; }); });
}
function skin(part, slot, sides, stations, flip) { // stations: [x, how round (0 to 1), scale of the round radius]
  for (const side of sides) part.grid(slot, side.map(({ flat, round }) => stations.map(([x, s, k = 1]) => { const c = round.map((v, i) => ROUND[i] + (v - ROUND[i]) * k); return [x, flat[0] + (c[0] - flat[0]) * s, flat[1] + (c[1] - flat[1]) * s]; })), flip);
}
function roundOutlet() {
  const p = new Part(), s = 'printRed', F = { ...SIDE }, big = [46.37, 19.1, 78.8, 124.55], small = [49.37, 22.1, 75.8, 121.55];
  // The throat, 10 mm long, its top corners relieved for the two screw heads beside it.
  const notched = [[46.37, 19.1], [74.8, 19.1], [74.8, 22], [78.8, 22], [78.8, 121.65], [74.8, 121.65], [74.8, 124.55], [46.37, 124.55]], inner = [[49.37, 22.1], [73, 22.1], [73, 24.6], [75.8, 24.6], [75.8, 119.05], [73, 119.05], [73, 121.55], [49.37, 121.55]];
  p.plate(s, F, notched, [inner], -120, -110.05);
  const a = ring(big, 50), b = ring(small, 47), bell = Array.from({ length: 8 }, (unused, i) => [-121 - 29 * i / 7, i / 7]);
  skin(p, s, a, [[-120, 0], [-121, 0]], true); skin(p, s, a, bell, true); skin(p, s, a, [[-150, 1], [-169.4, 1]], true); skin(p, s, a, [[-169.4, 1], [-170, 1, 0.988]], true);
  skin(p, s, b, [[-120, 0], [-121, 0]]); skin(p, s, b, bell); skin(p, s, b, [[-150, 1], [-169.5, 1]]); skin(p, s, b, [[-169.5, 1], [-170, 1, 1.0106]]);
  a.forEach((side, i) => { p.grid(s, side.map(({ round }, k) => [[-170, ...round.map((v, c) => ROUND[c] + (v - ROUND[c]) * 0.988)], [-170, ...b[i][k].round.map((v, c) => ROUND[c] + (v - ROUND[c]) * 1.0106)]]), true); p.grid(s, side.map(({ flat }, k) => [[-120, ...b[i][k].flat], [-120, ...flat]]), true); });
  return p;
}
function coldFanSupport() {
  const p = new Part(), s = 'sheetSteel', e = 'sheetEdge', z0 = 10, F = (x) => ({ o: [x, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] });
  const shape = [[z0, -82], [z0, -62.5], [19.9, -62.5], [19.9, 2.5], [z0, 2.5], [z0, 22], [123.825, 22], [123.825, -82]];
  p.plate({ top: s, side: e }, FLAT, shape, [circle(DUCT.fan[1], DUCT.fan[0], DUCT.opening, 48), ...FAN_HOLES.map(([x, z]) => circle(z, x, 1.7, 12))], 7.04, 9.54);
  for (const [x, holes] of [[-72.25, 1], [12.25, -1]]) p.sheet(s, F(x), [[8.29, z0], [8.29, 0.635], [-16.46, 0.635]], 2.5, 5.27, [-9.75, 9.75], [{ leg: 1, s: 9.75, w: holes, r: 1.7 }, { leg: 1, s: 19.75, w: holes, r: 1.7 }], { edge: e });
  return p;
}

// ---- fans: a plain frame and rotor of our own drawing; no maker's shape ----
// Local frame: h from 0 (inlet) to depth (outlet), the air leaving along +h.
const FAN = { large: { size: 119, depth: 24.95, ring: 57.2, hub: 21, blades: 7, hole: 52.5, bolt: 2.15 }, small: { size: 92, depth: 24.9, ring: 43.6, hub: 17, blades: 7, hole: 41.25, bolt: 1.9 } };
function fanFrame(k, slot) {
  const { size, depth, ring, hub, hole, bolt } = FAN[k], p = new Part(), F = { ...FRONT }, h = size / 2, o = rounded(-h, -h, h, h, size * 0.055, 5), holes = [circle(0, 0, ring, 48), ...[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => circle(a * hole, b * hole, bolt, 12))], t = 3.6;
  p.plate(slot, F, o, holes, 0, t, { breakTop: 0.5, breakBottom: 0.5 }); p.plate(slot, F, o, holes, depth - t, depth, { breakTop: 0.5, breakBottom: 0.5 });
  p.turned(slot, F, [[ring, t], [ring + 1.5, t], [ring + 1.5, depth - t], [ring, depth - t]], { sides: 48, ring: true });
  // Four ribs hold the hub's cup at the outlet.
  p.turned(slot, F, [[0, depth - 3.4], [hub + 1, depth - 3.4], [hub + 1, depth - 0.8], [hub, depth - 0.3], [0, depth - 0.3]], { sides: 32 });
  for (let i = 0; i < 4; i++) { const g = Math.PI / 4 + i * Math.PI / 2 + 0.35, G = frame([0, 0, 0], [Math.cos(g), Math.sin(g), 0], [-Math.sin(g), Math.cos(g), 0]); p.plate(slot, G, rect(hub, -1.9, ring + 0.8, 1.9), [], depth - 3.3, depth - 0.5); }
  return p;
}
function fanRotor(k, slot) {
  const { depth, ring, hub, blades } = FAN[k], p = new Part(), F = { ...FRONT }, top = depth - 4.6, h0 = 1.6;
  p.turned(slot, F, [[0, h0], [hub - 1.6, h0], [hub - 0.4, h0 + 0.5], [hub, h0 + 1.7], [hub, top], [0, top]], { sides: 40 });
  // Each blade: a thin twisted sheet from the hub to just inside the ring, swept back towards the tip.
  const rows = 6, cols = 8, tip = ring - 1.1, rise = top - h0 - 2;
  for (let b = 0; b < blades; b++) {
    const skin = (side) => Array.from({ length: rows + 1 }, (unused, i) => { const v = i / rows, r = hub - 0.6 + (tip - hub + 0.6) * v, wide = 0.80 - 0.16 * v, lean = -0.38 * v * v, high = rise * (0.98 - 0.12 * v);
      return Array.from({ length: cols + 1 }, (unused2, j) => { const s = j / cols, g = b * 2 * Math.PI / blades + lean + (s - 0.5) * wide, thick = side * 1.0 * Math.sqrt(Math.max(0, 1 - (2 * s - 1) ** 6)) * (1.1 - 0.35 * v), camber = 1.6 * Math.sin(Math.PI * s), slope = high / (wide * r), n = Math.hypot(1, slope);
        const a = g - thick * slope / n / r, w = h0 + 1 + (rise - high) / 2 + s * high + camber * 0.5 + thick / n; return [r * Math.cos(a), r * Math.sin(a), w]; }); });
    const A = skin(1), B = skin(-1); p.grid(slot, A); p.grid(slot, B, true);
    const strip = (P, Q) => p.grid(slot, [P, Q], true); strip(B[rows], A[rows]); strip(A[0], B[0]);
  }
  return p;
}
// The rotor turns this way about the outlet's axis, seen along +h: the blades push the air towards +h.
export const ROTOR_TURN = -1;
const RADIATOR_FANS = [77, -43];
export const fanPlace = (k, layout = 'compact') => k === 'cold'
  ? layout === 'compact' ? { o: [-30, -18, 71.825], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] } : { o: [57.5, 64, 71.825], u: [0, 0, 1], v: [0, 1, 0], w: [-1, 0, 0] }
  : { o: [64.95 + LAYOUTS[layout].right, RADIATOR_FANS[k], 71.825], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] };

// ---- the hot side ----
function radiatorFrame() {
  const p = new Part(), s = 'radiator', [y0, y1, z0, z1] = [-115, 155, 11.825, 131.825], o = rounded(y0, z0, y1, z1, 5, 5), [a, b, c, d] = [-95, 135, 17.825, 125.825];
  p.plate(s, SIDE, o, [rect(a, c, b, d)], 92, 120, { breakTop: 1 });
  // The fan side: eight tabs carry the fan screws; two ports at the top.
  const tab = 7.5, spans = [[-95, -89.5], [3.5, 15.5], [18.5, 30.5], [123.5, 135]], edge = (z, dir, list) => list.flatMap(([m, n]) => dir > 0 ? [[m, z], [m, z + tab], [n, z + tab], [n, z]] : [[n, z], [n, z - tab], [m, z - tab], [m, z]]);
  const window = [...edge(c, 1, spans), ...edge(d, -1, [...spans].reverse())].filter(([y, z], i, all) => { const [m, n] = all[(i + 1) % all.length]; return Math.hypot(y - m, z - n) > 1e-6 && !((y === a || y === b) && (z === c || z === d)); });
  p.plate(s, SIDE, o, [window, ...RADIATOR_FANS.flatMap((y) => [[-52.5, -52.5], [52.5, -52.5], [52.5, 52.5], [-52.5, 52.5]].map(([m, n]) => circle(y + m, 71.825 + n, 1.6, 10))), circle(146.5, 41.825, 5.4, 24), circle(146.5, 101.825, 5.4, 24)], 90, 92);
  return p;
}
function radiatorCore() {
  const p = new Part(), [z0, z1] = [17.9, 125.75];
  // Fine fins between flat tubes; the tubes stand 0.7 mm proud, and a side plate closes the core in a straight line at either edge.
  for (let y = -93.6; y < 134.5; y += 2.5) p.box('fins', [94, y, z0 + 0.8], [115.9, y + 0.7, z1 - 0.8]);
  for (let i = 0; i < 9; i++) p.box('tubes', [94.6, -95, 21.8 + 12.5 * i - 1], [116.6, 135, 21.8 + 12.5 * i + 1]);
  for (const [a, b] of [[z0, z0 + 1.5], [z1 - 1.5, z1]]) p.box('tubes', [94, -95, a], [117, 135, b]);
  return p;
}
const endRail = (y) => new Part().sheet('sheetBracket', { o: [0, y, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }, [[0.635, 100], [0.635, 130.27], [146.825, 130.27]], 2.54, 5.27, [-10, 10], [{ leg: 0, s: 7.5, w: 0, r: 1.7 }, { leg: 0, s: 18.5, w: 0, r: 1.7 }, { leg: 1, s: 18.19, w: 0, r: 1.7 }, { leg: 1, s: 124.19, w: 0, r: 1.7 }]);
function endClips() {
  const p = new Part();
  for (const top of [true, false]) for (const z of [18.825, 124.825]) { const y = (v) => (top ? v : 40 - v); p.sheet('sheetBracket', { o: [0, 0, z], u: [1, 0, 0], v: [0, 1, 0], w: [0, 0, 1] }, [[88.7, y(145)], [88.7, y(160.27)], [127.73, y(160.27)], [127.73, y(177)]], 2.52, 5.27, [-6, 6], [{ leg: 2, s: 9.73, w: 0, r: 1.7 }]); }
  return p;
}
function clipScrews() { const p = new Part(); for (const y of [170, -130]) for (const z of [18.825, 124.825]) { screw(p, 'screwBlack', left(125.92, y, z), 3, 10, { washer: 0.45 }); nut(p, 'zinc', right(131.6, y, z), 3, 1.17); } return p; }
const divider = () => new Part().sheet('sheetSteel', { o: [0, 1.5, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }, [[144.375, 31.27], [0.635, 31.27], [0.635, 52.54]], 2.54, 5.27, [-116.5, 116.5], [93, 1.5, -90].map((y) => ({ leg: 1, s: 11.27, w: y - 1.5, r: 1.7 })), { edge: 'sheetEdge' });

// ---- pump, fittings, hoses ----
function pump() {
  const p = new Part(), box = [-7, 129.5, 27, 163.5], n = [10, 146.5];
  p.plate('rubber', FRONT, rounded(...box, 6), [], -0.6, 4.8); p.plate('plasticBlack', FRONT, rounded(...box, 2, 4), [], 4.8, 36.2, { breakBottom: 0.6 }); p.plate('plasticBlack', FRONT, rounded(-6.4, 130.1, 26.4, 162.9, 1.6, 4), [], 36.2, 36.8); p.plate('plasticBlack', FRONT, rounded(...box, 2, 4), [], 36.8, 39.8, { breakTop: 0.8 });
  p.turned('plasticBlack', out(...n, 39.8), [[0, 0], [5.4, 0], [5.4, 1.5], [3.95, 1.9], [3.95, 15.6], [3.4, 17], [0, 17]], { sides: 24 });
  p.turned('plasticBlack', left(-7, 146.5, 33.825), [[0, 0], [5.4, 0], [5.4, 1.3], [3.95, 1.7], [3.95, 7.6], [3.4, 8.6], [0, 8.6]], { sides: 24 });
  p.plate('rubber', FRONT, rounded(2.6, 132.5, 17.4, 160.5, 2, 3), [circle(...n, 7, 28)], 39.85, 42.78);
  for (const [x, y] of [[-3.6, 133], [23.6, 133], [-3.6, 160], [23.6, 160]]) p.turned('screwBlack', out(x, y, 39.8), [[0, 0], [1.9, 0], [1.7, 0.9], [0.9, 1.3], [0, 1.35]], { sides: 12 });
  return p;
}
const strap = () => new Part().sheet('sheetBracket', { o: [10, 0, 0], u: [0, 1, 0], v: [0, 0, 1], w: [1, 0, 0] }, [[109.5, 0.635], [126.23, 0.635], [126.23, 44.1], [166.77, 44.1], [166.77, 0.635], [183.5, 0.635]], 2.54, 5.27, [-10, 10], [{ leg: 0, s: 6, w: 0, r: 1.7 }, { leg: 2, s: 20.27, w: 0, r: 7 }, { leg: 4, s: 10.73, w: 0, r: 1.7 }]);
// A plain hose fitting: seal, hexagon, barbed stem along +h. The thread below the seal is left out.
function fitting(F) {
  const p = new Part(), k = 8.1 / Math.cos(Math.PI / 6), hex = Array.from({ length: 6 }, (unused, i) => [k * Math.cos(i * Math.PI / 3), k * Math.sin(i * Math.PI / 3)]);
  p.turned('rubber', F, [[4, 0.04], [7.9, 0.04], [7.9, 0.6], [4, 0.6]], { sides: 28, ring: true });
  p.plate('fitting', F, hex, [], 0.6, 6.6, { breakTop: 0.5, breakBottom: 0.3 }); const barbs = [14, 20, 26].flatMap((h) => [[3.8, h], [4.0, h + 0.2], [3.75, h + 2.4]]);
  return p.turned('fitting', F, [[0, 6.6], [5, 6.6], [5, 8.2], [3.7, 8.8], ...barbs, [3.7, 28.4], [2.9, 29], [0, 29]], { sides: 24, crease: 20 });
}
export const FITTINGS = { blockIn: [-100, 71.825], blockOut: [-20, 71.825], radiatorOut: 101.825, radiatorIn: 41.825 };
const fittingFrame = (k, layout) => (k.startsWith('block') ? up(FITTINGS[k][0], 108.9, FITTINGS[k][1]) : left(90 + LAYOUTS[layout].right, 146.5, FITTINGS[k]));
// A clamp at a hose's end: a steel band with its screw, and the red grip next to it, as in the build. s: distance from the hose's end.
function clamp(part, path, fromEnd) {
  const p = fromEnd ? [...path].reverse() : path, d = unit(sub(p[1], p[0])), side = unit(Math.abs(d[2]) > 0.9 ? [1, 0, 0] : Math.abs(d[1]) > 0.9 ? [0.6, 0, 0.8] : [0, 0.8, 0.6]), F = frame(p[0], side, cross(d, side)), G = dot(F.w, d) > 0 ? F : frame(p[0], cross(d, side), side);
  part.turned('clampSteel', G, [[6.06, 2.6], [6.75, 2.6], [6.75, 7.4], [6.06, 7.4]], { sides: 28, ring: true });
  part.plate('clampSteel', G, rect(6.4, -3.4, 10.6, 3.4), [], 2.2, 7.8, { breakTop: 0.4, breakBottom: 0.4 });
  const S = { o: at(G, 8.8, 3.4, 5), u: G.u, v: mul(G.w, -1), w: G.v }; part.turned('clampSteel', S, [[0, 0], [1.9, 0], [1.9, 2.4], [1.5, 2.8], [0, 2.8]], { sides: 12 });
  part.turned('grip', G, [[6.06, 8.4], [7.5, 8.4], [7.7, 8.9], [7.7, 13.6], [7.5, 14.1], [6.06, 14.1]], { sides: 28, ring: true });
}
function hose(key, layout) {
  const path = hosePath(key, layout, 7.5), L = pathLength(path), wall = new Part(), water = new Part();
  wall.bar('hoseClear', path, HOSE.outside, { sides: 20, ends: false });
  for (const [i, j] of [[0, 1], [path.length - 1, path.length - 2]]) { const d = unit(sub(path[i], path[j])), a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], F = frame(path[i], a, cross(d, a)), G = dot(F.w, d) > 0 ? F : frame(path[i], cross(d, a), a); wall.cap('hoseClear', G, circle(0, 0, HOSE.outside, 20), [circle(0, 0, HOSE.bore + 0.25, 20).reverse()], 0, true); }
  // The water between the two stems; uv.x is the distance along the line, so that a page can run a front through it.
  water.bar('water', cut(path, HOSE.overBarb - (key === 'pumpToBlock' ? 9 : 0) + 0.2, L - (key === 'radiatorToPump' ? 13.2 : HOSE.overBarb + 0.2)), HOSE.bore - 0.1, { sides: 14, metre: true });
  return { wall, water, path, length: L };
}

// ---- the board and what holds everything to it ----
const BOARD_HOLES = { coldFan: [[11.25, -11.46], [11.25, -1.46], [-71.25, -11.46], [-71.25, -1.46]], pump: [[10, 115.5], [10, 177.5]], coldhead: [[-98, 56], [-98, 66], [-22, 56], [-22, 66]], radiator: [[107.5, -130], [118.5, -130], [107.5, 170], [118.5, 170]], divider: [[42.54, 93], [42.54, 1.5], [42.54, -90]], strap: [[-120, -125], [-120, 175], [130, -125], [130, 175]] };
const boardHoles = (layout) => { const { right: r, pump: p } = LAYOUTS[layout], shift = { radiator: r, divider: r, pump: p }; return Object.fromEntries(Object.entries(BOARD_HOLES).map(([k, list]) => [k, k === 'coldFan' && layout === 'earlier' ? [[41, 22.75], [51, 22.75], [41, 105.25], [51, 105.25]] : list.map(([x, y]) => [x + (k === 'strap' && x > 0 ? LAYOUTS[layout].board[1] - 140 : shift[k] || 0), y])])); };
function board(layout) {
  const holes = boardHoles(layout), [x0, x1] = LAYOUTS[layout].board;
  return new Part().plate({ top: 'wood', side: 'woodEdge', hole: 'woodEdge' }, FRONT, rect(x0, BOARD.y[0], x1, BOARD.y[1]), Object.entries(holes).flatMap(([k, list]) => list.map(([x, y]) => circle(x, y, k === 'strap' ? 2.6 : 1.7, k === 'strap' ? 18 : 12))), BOARD.z[0], BOARD.z[1], { layers: ['woodEdge', 'woodPly', 'woodEdge', 'woodPly', 'woodEdge', 'woodPly', 'woodEdge'] });
}
const boardScrews = (list) => { const p = new Part(); for (const [x, y] of list) screw(p, 'screwBlack', out(x, y, 2.45), 3, 16, { washer: 0.5 }); return p; };
const boardNuts = (lists) => { const p = new Part(); for (const [x, y] of lists.flat()) nut(p, 'zinc', back(x, y, BOARD.z[0]), 3, 1.5); return p; };

// ---- everything, in place ----
// Groups name what moves together (motion.mjs). `pivot` marks a part that turns about its own axis: its mesh is stored about that axis.
export function moduleParts(layout = 'compact') {
  const L = LAYOUTS[layout], holes = boardHoles(layout), list = [], shifted = (part, dx) => (dx ? new Part().join(part, (p) => [p[0] + dx, p[1], p[2]]) : part), put = (name, group, part, more = {}) => list.push({ name, group, part, ...more });
  put('Backboard', 'fixed', board(layout)); put('Backboard nuts', 'fixed', boardNuts([holes.coldFan, holes.pump, holes.coldhead, holes.radiator, holes.divider]));
  put('Radiator frame', 'fixed', shifted(radiatorFrame(), L.right)); put('Radiator fins', 'fixed', shifted(radiatorCore(), L.right));
  put('Radiator bracket, lower', 'fixed', shifted(endRail(-130), L.right)); put('Radiator bracket, upper', 'fixed', shifted(endRail(170), L.right)); put('Radiator clips', 'fixed', shifted(endClips(), L.right)); put('Radiator clip screws', 'fixed', shifted(clipScrews(), L.right)); put('Radiator bracket screws', 'fixed', boardScrews(holes.radiator));
  RADIATOR_FANS.forEach((y, i) => {
    const F = fanPlace(i, layout), which = i ? 'lower' : 'upper', screws = new Part();
    put(`Radiator fan ${which} frame`, 'radiatorFans', new Part().join(fanFrame('large', 'plasticFrame'), ...into(F))); put(`Radiator fan ${which} rotor`, 'radiatorFans', fanRotor('large', 'plasticWhite'), { pivot: F, rotor: 'large' });
    for (const [a, b] of [[-52.5, -52.5], [52.5, -52.5], [52.5, 52.5], [-52.5, 52.5]]) screw(screws, 'screwBlack', left(F.o[0] - 0.48, y + a, 71.825 + b), 3, 27.2, { washer: 0.45 });
    put(`Radiator fan ${which} screws`, 'radiatorFans', screws);
  });
  put('Divider sheet', 'divider', shifted(divider(), L.right)); put('Divider screws', 'divider', boardScrews(holes.divider));
  put('Cold side rail, left', 'fixed', coldheadRail(-98)); put('Cold side rail, right', 'fixed', coldheadRail(-22)); put('Cold side rail screws', 'fixed', boardScrews(holes.coldhead)); put('Cold side spacers and screws', 'fixed', coldheadClamps());
  put('Cold heatsink', 'heatsink', heatsink()); put('Cold side screws', 'heatsink', heatsinkScrews());
  put('Round air outlet', 'outlet', roundOutlet());
  const cold = fanPlace('cold', layout);
  if (layout === 'compact') {
    put('Printed air duct', 'fixed', duct()); put('Cold fan bracket', 'fixed', coldFanSupport());
  } else {
    put('Printed air duct', 'fixed', earlierDuct()); put('Cold fan bracket', 'fixed', earlierFanSupport());
  }
  put('Cold fan bracket screws', 'fixed', boardScrews(holes.coldFan));
  put('Cold fan frame', 'coldFan', new Part().join(fanFrame('small', 'plasticBlack'), ...into(cold))); put('Cold fan rotor', 'coldFan', fanRotor('small', 'plasticBlack'), { pivot: cold, rotor: 'small' });
  { const p = new Part(); for (const [a, b] of [[-41.25, -41.25], [41.25, -41.25], [41.25, 41.25], [-41.25, 41.25]]) screw(p, 'brass', { o: at(cold, a, b, -0.48), u: cold.v, v: cold.u, w: mul(cold.w, -1) }, 3, layout === 'compact' ? 34.5 : 31, { washer: 0.45 }); put('Cold fan screws', 'coldFan', p); }
  PELTIER.places.forEach((c, i) => { const n = i + 1; put(`Peltier module ${n}`, 'peltier', peltier(c)); put(`Peltier module ${n} red lead`, 'peltier', leads(c, 'wireRed')); put(`Peltier module ${n} black lead`, 'peltier', leads(c, 'wireBlack')); });
  put('Waterblock base', 'base', waterblockBase()); put('O-ring', 'ring', oRing()); put('Waterblock cover', 'cover', waterblockCover());
  DRAWING.coverHoles.forEach((q, i) => { const [z, x] = block(q); put(`Cover screw ${i + 1}`, 'cover', screw(new Part(), 'screwBlack', up(x, 109.44, z), 3, 16, { washer: 0.5 })); });
  put('Pump', 'loop', shifted(pump(), L.pump)); put('Pump strap', 'loop', shifted(strap(), L.pump)); put('Pump strap screws', 'strapScrews', boardScrews(holes.pump));
  for (const [k, name] of [['blockIn', 'Waterblock inlet fitting'], ['blockOut', 'Waterblock outlet fitting'], ['radiatorOut', 'Radiator outlet fitting'], ['radiatorIn', 'Radiator inlet fitting']]) put(name, 'loop', fitting(fittingFrame(k, layout)));
  const clamps = new Part();
  for (const [key, name] of [['radiatorToPump', 'radiator to pump'], ['pumpToBlock', 'pump to waterblock'], ['blockToRadiator', 'waterblock to radiator']]) { const { wall, water, path } = hose(key, layout); put(`Water, ${name}`, 'loop', water); put(`Hose, ${name}`, 'loop', wall); clamp(clamps, path, false); clamp(clamps, path, true); }
  put('Hose clamps', 'loop', clamps);
  return list;
}

// The earlier layout's own two pieces: the fan stood beside the fins and blew into them from the right. Numbers from its CAD.
const EARLIER = { back: [19.1, 124.55], wall: [21.62, 122.03], lip: [23.43, 120.22], floor: [46.4, 49], cone: [0.05, 27.6] };
const EARLIER_HOLES = [[22.75, 30.575], [105.25, 30.575], [105.25, 113.075], [22.75, 113.075]].map((q) => circle(...q, 1.7, 14));
function earlierDuct() {
  const p = new Part(), s = 'printBlack', { back: [z0, z1], wall: [w0, w1], lip: [l0, l1], floor: [f0, f1], cone: [x0, x1] } = EARLIER;
  // The tray under the fins, and from their right-hand ends (X = -10) to the cone a collar, 10 mm long: a floor and two walls with a
  // lip inside each, relieved for the two screw heads. The heatsink's plate closes it at the top.
  p.plate(s, FLAT, [[w0, -110], [w1, -110], [w1, -10], [z1, -10], [z1, 0], [z0, 0], [z0, -10], [w0, -10]], [], f0, f1);
  for (const [o, w, l, face] of [[z0, w0, l0, 1], [z1, w1, l1, -1]]) {
    p.plate(s, FLAT, rect(Math.min(o, w), -10, Math.max(o, w), 0), [], f1, 72); p.plate(s, FLAT, rect(Math.min(o, l), -10, Math.max(o, l), 0), [], 72, 74);
    const head = Array.from({ length: 11 }, (unused, i) => { const t = Math.acos(1.275 / 4) * (i / 5 - 1); return [o + face * (4 * Math.cos(t) - 1.275), -6 + 4 * Math.sin(t)]; });
    p.plate(s, FLAT, [[o, -10], ...head, [o, 0], [l, 0], [l, -10]], [], 74, 78.8);
  }
  // The cone: from the collar's rectangle to the fan's circle, a wall 2.4 to 3 mm thick, closed at both ends.
  const c = [64, 71.825], edge = [18, 8, 18, 8], outline = ([y0, a, y1, b]) => { const q = [[y1, a], [y1, b], [y0, b], [y0, a]]; return q.flatMap((v, k) => { const w = q[(k + 1) % 4], n = edge[k]; return Array.from({ length: n }, (unused, m) => [v[0] + (w[0] - v[0]) * m / n, v[1] + (w[1] - v[1]) * m / n]); }); };
  const outer = outline([f0, z0, 81.64, z1]), angle = outer.map(([y, z]) => Math.atan2(z - c[1], y - c[0])), inner = outline([f1, w0, 79.2, w1]), station = (o, r, f) => o.map(([y, z], i) => [x0 + (x1 - x0) * f, y + (c[0] + r * Math.cos(angle[i]) - y) * f, z + (c[1] + r * Math.sin(angle[i]) - z) * f]);
  const rows = (o, r) => { const S = Array.from({ length: 7 }, (unused, j) => station(o, r, j / 6)); return Array.from({ length: outer.length + 1 }, (unused, i) => S.map((q) => q[i % outer.length])); }, A = rows(outer, 46.4), B = rows(inner, 43.4);
  p.grid(s, A); p.grid(s, B, true); p.grid(s, A.map((q, i) => [B[i][0], q[0]])); p.grid(s, A.map((q, i) => [q[6], B[i][6]]));
  // The flange the fan's bracket is screwed to.
  return p.plate(s, SIDE, rect(12, 19.82, 116, 123.83), [circle(...c, 43.35, 48), ...EARLIER_HOLES], x1, 29.95);
}
function earlierFanSupport() {
  const p = new Part(), s = 'sheetSteel', e = 'sheetEdge', shape = [[12, 10], [31.75, 10], [31.75, 19.83], [96.25, 19.83], [96.25, 10], [116, 10], [116, 123.825], [12, 123.825]];
  p.plate({ top: s, side: e }, SIDE, shape, [circle(64, 71.825, 43, 48), ...EARLIER_HOLES], 30, 32.5);
  for (const y of [21.875, 106.125]) p.sheet(s, { o: [0, y, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }, [[10, 31.25], [0.635, 31.25], [0.635, 56]], 2.5, 5.27, [-9.875, 9.875], [9.75, 19.75].map((d) => ({ leg: 1, s: d, w: (y < 64 ? 22.75 : 105.25) - y, r: 1.7 })), { edge: e });
  return p;
}
// Figure 3's parts: the waterblock and the four Peltier modules alone, with the O-ring as it comes: round.
export function waterblockParts() {
  const keep = (n) => /^(Waterblock base|Peltier module \d$|Cover screw)/.test(n);
  return moduleParts().filter((p) => keep(p.name)).concat({ name: 'Waterblock cover', group: 'cover', part: waterblockCover({ threads: true }) }, { name: 'O-ring', group: 'ring', part: oRing('free') });
}
