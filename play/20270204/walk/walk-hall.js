// The hall as the walking needs it, read from the hall designer's layout file. This is the only place that knows how that file is written: if the
// file changes its format, change it here and nowhere else. Plain numbers in, plain numbers out: no THREE, no page, no clock.
//
// Axes, here and in walk-core.js: metres, x across, y into the hall, z up; angles in radians counter-clockwise from above, 0 looks into the hall (+y).
// In three.js that is position (x, z, -y) and rotation.y = angle (walk-core.js, `toThree`).
import { BODY, EYE } from './walk-core.js';

// names(item) -> { name, line, project } : the machines' names come from one table (shell.js, PLAYS); what the file calls them is only used where that is silent.
// A place's `key` is the project whose page belongs to it, `game` the game that runs on it (two machines may belong to one project).
export function readHall(layout, { names = null } = {}) {
  const outline = ccw(layout.floor.outline.map(([x, y]) => [x, y])), solids = [], steps = [], places = [];
  const add = (item, points) => { for (const part of convexParts(ccw(points))) solids.push({ ...shape(item.id, part), height: item.height || 2, of: item.of || null }); }; // of: a screen or a sign that stands by itself belongs to that machine
  for (const item of layout.items) {
    const points = item.footprint.map(([x, y]) => [x, y]), before = solids.length;
    if (item.solid) add(item, points);
    // A machine one sits in is as high as its sign only at its screen; the seat before it is low, and what stands behind is seen (and clicked) over it.
    if (item.solid && item.play?.seated && item.play.screen) for (const one of solids.slice(before)) one.parts = lowSeat(one, item.play);
    // Under the lamp of the pool table one sees (and clicks) what stands behind: the table and the lamp are two things with air between them.
    else if (item.solid && item.form === 'pool') for (const one of solids.slice(before)) one.parts = [{ ...shape(one.id, one.points), height: TABLE }, { ...shape(one.id, one.points), height: one.height, base: LAMP }];
    else if (item.step) steps.push({ id: item.id, height: item.step, ...shape(item.id, ccw(points)) });
    const view = item.play || item.look; if (!view || !item.project) continue; // (furniture, and what hangs above the heads)
    const given = names?.(item) || {}, middle = item.box?.center || centre(points);
    places.push({
      id: item.id, key: given.project || item.project, game: item.game || null, kind: item.kind === 'game' ? 'game' : item.kind === 'resume' ? 'resume' : 'display',
      name: given.name || item.sign || item.id, line: given.line || '', title: given.title || '', zone: item.zone || null,
      stand: { x: view.stand[0], y: view.stand[1] }, eye: view.eye ?? EYE, look: { x: view.look[0], y: view.look[1], z: view.look[2] ?? 1.3 },
      // a seat, or the step one plays on, is part of the machine; one gets in and out from `board`, which is on free floor
      seated: Boolean(view.seated || view.stepUp), board: view.board ? { x: view.board[0], y: view.board[1] } : null,
      points, middle: { x: middle[0], y: middle[1] }, height: item.height || 2,
    });
  }
  const { spot, direction, eye = EYE, fovAcross = 68 } = layout.entrance, long = Math.hypot(...direction) || 1;
  return {
    outline, height: layout.room?.height ?? 4, walls: outline.map((a, i) => wall(a, outline[(i + 1) % outline.length])), solids, steps, places,
    box: boxOf(outline), start: { x: spot[0], y: spot[1], yaw: Math.atan2(-direction[0], direction[1]) }, eye, across: fovAcross,
    entrance: { id: 'entrance', key: null, kind: 'entrance', name: 'the entrance', line: '', stand: { x: spot[0], y: spot[1] }, eye, look: { x: spot[0] + direction[0] / long * 8, y: spot[1] + direction[1] / long * 8, z: eye }, seated: false, board: null },
    door: layout.entrance.door || null, zones: (layout.zones || []).map((zone) => ({ id: zone.id, name: zone.name, box: zone.box })), body: BODY, graph: null,
  };
}
export const placeOf = (hall, id) => hall.places.find((place) => place.id === id) || hall.places.find((place) => place.game === id) || hall.places.find((place) => place.key === id && place.kind !== 'display') || hall.places.find((place) => place.key === id) || null;

// ---- shapes ----
const area = (p) => p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0) / 2;
const ccw = (p) => (area(p) < 0 ? [...p].reverse() : p);
const centre = (p) => [p.reduce((s, [x]) => s + x, 0) / p.length, p.reduce((s, [, y]) => s + y, 0) / p.length];
const boxOf = (p) => ({ x0: Math.min(...p.map(([x]) => x)), x1: Math.max(...p.map(([x]) => x)), y0: Math.min(...p.map(([, y]) => y)), y1: Math.max(...p.map(([, y]) => y)) });
function wall([ax, ay], [bx, by]) { const long = Math.hypot(bx - ax, by - ay); return { ax, ay, bx, by, long, ux: (bx - ax) / long, uy: (by - ay) / long }; }
function shape(id, points) { return { id, points, edges: points.map((a, i) => wall(a, points[(i + 1) % points.length])), box: boxOf(points) }; }
const TABLE = 1.05, LAMP = 1.6; // m: the table with the launcher on it, the lamp's lower edge
const SEAT = 1.2, HOOD = 0.35; // how high the seat stands; how far the sign and the sides reach out before the screen
function lowSeat({ id, points, height }, { stand, look, screen }) {
  const long = Math.hypot(look[0] - stand[0], look[1] - stand[1]) || 1, nx = (look[0] - stand[0]) / long, ny = (look[1] - stand[1]) / long, far = ([x, y]) => (x - screen.center[0]) * nx + (y - screen.center[1]) * ny + HOOD;
  const half = (side) => points.flatMap((a, i) => { const b = points[(i + 1) % points.length], p = far(a) * side, q = far(b) * side, cut = p * q < 0 ? [[a[0] + (b[0] - a[0]) * p / (p - q), a[1] + (b[1] - a[1]) * p / (p - q)]] : []; return p >= 0 ? [a, ...cut] : cut; });
  return [[half(1), height], [half(-1), Math.min(SEAT, height)]].filter(([p]) => p.length > 2).map(([p, high]) => ({ ...shape(id, p), height: high }));
}
// A footprint is nearly always a rectangle. One that is not convex is cut into triangles, so that everything after this only ever meets convex shapes.
function convexParts(points) {
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  if (points.every((b, i) => turn(points[(i + points.length - 1) % points.length], b, points[(i + 1) % points.length]) >= -1e-9)) return [points];
  const rest = [...points], parts = []; let guard = 200;
  while (rest.length > 3 && guard--) for (let i = 0; i < rest.length; i++) {
    const a = rest[(i + rest.length - 1) % rest.length], b = rest[i], c = rest[(i + 1) % rest.length];
    if (turn(a, b, c) <= 1e-12 || rest.some((p) => p !== a && p !== b && p !== c && turn(a, b, p) >= 0 && turn(b, c, p) >= 0 && turn(c, a, p) >= 0)) continue;
    parts.push([a, b, c]); rest.splice(i, 1); break;
  }
  return [...parts, rest];
}
