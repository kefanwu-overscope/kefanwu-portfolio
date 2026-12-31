// The field of LAST CONE STANDING: walls, poles, stacks, hand-ins, corners, and the ways between them. Metres; x to the right, y away from the visitor's own wall; an angle turns from x towards y.
// 16 poles in a square of 4 by 4, so far apart that a robot passes between two of them however it is turned. All of it is this game's own: heights, places and points are no figures of the project or of any contest.
export const HALF = 1.829, ROD = 0.013, PITCH = 0.80; //       half the field (12 ft across); half a pole's thickness; from pole to pole
export const HEIGHTS = Object.freeze([0.20, 0.42, 0.64, 0.851]), POINTS = Object.freeze([2, 3, 4, 5]); //   the four heights and what a cone on them brings (the tallest is the pole of the project's page)
export const NEST = 0.031, FOOT = 0.006; //                     a cone sits so much higher than the one under it; the lowest on its base
const LAY = [[0, 2, 2, 0], [1, 3, 3, 1], [1, 3, 3, 1], [0, 2, 2, 0]], at = (k) => (k - 1.5) * PITCH;
export const POLES = Object.freeze(LAY.flatMap((row, r) => row.map((size, c) => Object.freeze({ x: at(c), y: at(r), size, h: HEIGHTS[size], points: POINTS[size], row: r, col: c }))));
// three poles beside each other in a row, a column or a slope
export const LINES = Object.freeze(POLES.flatMap((p, i) => [[0, 1], [1, 0], [1, 1], [1, -1]].flatMap(([dr, dc]) => { const r = p.row + 2 * dr, c = p.col + 2 * dc; return r > 3 || c > 3 || c < 0 ? [] : [Object.freeze([i, i + 4 * dr + dc, i + 8 * dr + 2 * dc])]; })));
export const LINES_OF = Object.freeze(POLES.map((_, i) => LINES.flatMap((line, k) => (line.includes(i) ? [k] : []))));

// Where cones come from. side 0: the visitor's (near wall), 1: the rivals'. out: the way from the field to the wall behind it.
const both = (one) => [one, { ...one, side: 1, x: -one.x, y: -one.y, out: one.out.map((v) => -v) }];
export const SOURCES = Object.freeze([
  ...both({ kind: 'stack', side: 0, x: -1.70, y: 0, out: [-1, 0] }),
  ...both({ kind: 'chute', side: 0, x: -PITCH, y: -1.70, out: [0, -1] }), ...both({ kind: 'chute', side: 0, x: PITCH, y: -1.70, out: [0, -1] }),
  ...both({ kind: 'last', side: 0, x: 0, y: -1.70, out: [0, -1] }),
].map(Object.freeze));
export const CORNER = 1.38; //                                   a robot is parked when its middle is further out than this both ways, on its own side
export const corners = (side) => [-1, 1].map((x) => ({ x: x * 1.53, y: side ? 1.53 : -1.53 }));
export const parked = (r, side) => Math.abs(r.x) > CORNER && (side ? r.y : -r.y) > CORNER;

// ---- ways: the 5 by 5 places between the poles ----
const LANES = [-1.52, -PITCH, 0, PITCH, 1.52], CELLS = LANES.flatMap((y) => LANES.map((x) => ({ x, y })));
const near = (v) => LANES.reduce((best, lane, i) => (Math.abs(lane - v) < Math.abs(LANES[best] - v) ? i : best), 0);
export const cellAt = (x, y) => near(y) * 5 + near(x);
const offLine = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = dx * dx + dy * dy || 1e-9, t = Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l)); return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy); };
export const clear = (a, b, room = 0.33) => POLES.every((p) => offLine(p, a, b) >= room) && SOURCES.every((s) => offLine(s, a, b) >= room + 0.05);
const TAKEN = CELLS.map((c) => SOURCES.some((s) => Math.hypot(s.x - c.x, s.y - c.y) < 0.35)); // (where cones wait nobody drives through)
// The places to go through from a to b: [{x, y}, ...], b last. blocked: others in the way, [{x, y}]
export function wayTo(a, b, blocked = []) {
  if (clear(a, b) && blocked.every((o) => offLine(o, a, b) > 0.5 || Math.hypot(o.x - b.x, o.y - b.y) < 0.45)) return [b];
  let from = cellAt(a.x, a.y); if (TAKEN[from]) from = CELLS.reduce((best, c, i) => (!TAKEN[i] && Math.hypot(c.x - a.x, c.y - a.y) < Math.hypot(CELLS[best].x - a.x, CELLS[best].y - a.y) ? i : best), from ? 0 : 24); const to = cellAt(b.x, b.y), cost = Array(25).fill(Infinity), before = Array(25).fill(-1), done = Array(25).fill(false), busy = CELLS.map((c, i) => (i === from || i === to ? 0 : blocked.reduce((sum, o) => sum + (Math.hypot(o.x - c.x, o.y - c.y) < 0.5 ? 1.3 : 0), 0)));
  cost[from] = 0;
  for (;;) {
    let i = -1; for (let k = 0; k < 25; k++) if (!done[k] && cost[k] < Infinity && (i < 0 || cost[k] < cost[i])) i = k; if (i < 0 || i === to) break; done[i] = true;
    const r = Math.floor(i / 5), c = i % 5; for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const R = r + dr, C = c + dc; if (R < 0 || C < 0 || R > 4 || C > 4) continue; const k = 5 * R + C; if (TAKEN[k] && k !== to) continue; const sum = cost[i] + PITCH + busy[k] + (before[i] >= 0 && Math.abs(k - i) !== Math.abs(i - before[i]) ? 0.05 : 0); if (sum < cost[k]) { cost[k] = sum; before[k] = i; } }
  }
  const way = [b]; for (let i = to; i >= 0; i = before[i]) way.unshift(CELLS[i]); if (way.length > 2 && clear(a, way[1], 0.30)) way.shift(); if (way.length > 2 && clear(way.at(-3), b, 0.30)) way.splice(-2, 1); return way;
}
export const lengthOf = (a, way) => way.reduce((sum, p, i) => sum + Math.hypot(p.x - (i ? way[i - 1] : a).x, p.y - (i ? way[i - 1] : a).y), 0);
// from where a cone that lies somewhere can be taken
export const standsFor = (cone, reach) => CELLS.filter((c) => { const d = Math.hypot(c.x - cone.x, c.y - cone.y); return !TAKEN[CELLS.indexOf(c)] && d > reach[0] + 0.03 && d < reach[1] - 0.03 && POLES.every((p) => offLine(p, c, cone) >= 0.07); });
