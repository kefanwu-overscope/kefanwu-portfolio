// Walking through the hall in first person: movement, collision, the camera's pose, going by itself to a machine, which machine is in reach.
// Rules only: no THREE, no page, no clock, no Math.random. The hall comes from walk-hall.js; the state is plain and can be kept as JSON.
//
// Axes: metres, x across, y into the hall, z up; angles in radians counter-clockwise from above, 0 looks into the hall (+y); pitch plus is up.
// All numbers here are chosen for the feel, unless a line says otherwise.
export const STEP = 1 / 120;           // s, the fixed step; the picture stands between two steps (`pose`)
export const FRAME_MOST = 0.25;        // s, a longer frame counts as this long (a hidden page, a hitch); down to 4 frames a second the speed is the same

export const BODY = 0.30;              // m, half the width of a visitor (LAYOUT FILE: floor.note)
export const EYE = 1.65;               // m, eyes above the floor (LAYOUT FILE: entrance.eye)
export const WALK = 2.2, FAST = 4;     // m/s (BRIEF)
export const SPEED_UP = 0.085, SLOW_DOWN = 0.065; // s, time constants: nine tenths of the speed after 0.2 s, at rest within about 0.15 m: quick, with a trace of weight
export const REST = 0.02;              // m/s, slower than this without a wish is standing
export const BOB = 0.005, PACE = 0.76; // m up and down (hardly to be seen), m of one step
export const RISE = 0.07;              // s, how softly the eye follows a step in the floor
export const PITCH_MOST = 1.25;        // rad, how far up and down one can look
export const SLIP = 0.16, SLIP_SHARE = 0.5; // m: who walks into a machine this near to its corner is led round it; at this share of the wished speed

export const REACH = 1.8, REACH_ANGLE = 0.85, REACH_KEEP = 0.25, FACED = 6; // m from the body's middle to the machine (whoever walks past two steps away is told what it is), rad off the view's middle; m a new one must be nearer than the one that is offered already
export const CLEAR = 0.1;              // m more than BODY that a path keeps from a corner where there is room
export const TRIP = Object.freeze({ least: 1, most: 3.5, fixed: 0.8, perMetre: 0.135, speed: 5, turn: 2.1, up: 0.22, down: 0.38 }); // s; s plus s/m; m/s and rad/s at most: a picture of 68 degrees that races or whirls past makes one sick; shares of the time for speeding up and slowing down
export const TAKE_OVER = 0.06;         // rad: a caught mouse is never quite still; this much looking during a trip is a wish, any walking is one at once
export const GET_UP = 0.4;             // s from a seat back to the free floor beside it

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
export const heading = (dx, dy) => Math.atan2(-dx, dy); // the angle that looks along (dx, dy)

// ---- distances ----
// From a point to a convex shape: metres (below 0 inside), and the direction away from it.
function gapTo(shape, x, y, out) {
  let deep = -Infinity, best = Infinity;
  for (const e of shape.edges) {
    const rx = x - e.ax, ry = y - e.ay, side = rx * e.uy - ry * e.ux;
    if (side > deep) { deep = side; if (best === Infinity) { out.nx = e.uy; out.ny = -e.ux; } }
    if (side <= 0) continue;
    const t = clamp(rx * e.ux + ry * e.uy, 0, e.long), dx = rx - t * e.ux, dy = ry - t * e.uy, d = Math.hypot(dx, dy);
    if (d < best) { best = d; if (d > 1e-9) { out.nx = dx / d; out.ny = dy / d; } else { out.nx = e.uy; out.ny = -e.ux; } }
  }
  return (out.d = best === Infinity ? deep : best);
}
// From a point to a wall, plus on the inner side.
function gapToWall(w, x, y, out) {
  const rx = x - w.ax, ry = y - w.ay, t = rx * w.ux + ry * w.uy, side = ry * w.ux - rx * w.uy;
  if (t >= 0 && t <= w.long) { out.nx = -w.uy; out.ny = w.ux; return (out.d = side); }
  const s = clamp(t, 0, w.long), dx = rx - s * w.ux, dy = ry - s * w.uy, d = Math.hypot(dx, dy) || 1e-9;
  out.nx = dx / d; out.ny = dy / d; return (out.d = d);
}
const farFrom = (box, x, y, m) => x < box.x0 - m || x > box.x1 + m || y < box.y0 - m || y > box.y1 + m;
const G = { d: 0, nx: 0, ny: 0 };
export function insideOutline(hall, x, y) {
  let odd = false; for (const { ax, ay, bx, by } of hall.walls) if ((ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * (bx - ax)) odd = !odd;
  return odd;
}
// How far a point is from the nearest thing or wall, metres; below 0 inside a machine or outside the hall.
export function room(hall, x, y) {
  let least = Infinity; for (const s of hall.solids) least = Math.min(least, gapTo(s, x, y, G));
  let edge = Infinity; for (const w of hall.walls) { const t = clamp((x - w.ax) * w.ux + (y - w.ay) * w.uy, 0, w.long); edge = Math.min(edge, Math.hypot(x - w.ax - t * w.ux, y - w.ay - t * w.uy)); }
  return Math.min(least, insideOutline(hall, x, y) ? edge : -edge);
}
export const isFree = (hall, x, y, body = BODY) => room(hall, x, y) >= body - 1e-6;
// Does a body fit along the straight way from a to b?
function isClear(hall, ax, ay, bx, by, body) {
  const long = Math.hypot(bx - ax, by - ay); if (long < 1e-9) return isFree(hall, ax, ay, body);
  const ux = (bx - ax) / long, uy = (by - ay) / long, x0 = Math.min(ax, bx) - body, x1 = Math.max(ax, bx) + body, y0 = Math.min(ay, by) - body, y1 = Math.max(ay, by) + body;
  const off = (px, py) => { const t = clamp((px - ax) * ux + (py - ay) * uy, 0, long); return Math.hypot(px - ax - t * ux, py - ay - t * uy); };
  const least = body - 1e-6;
  for (const s of hall.solids) {
    if (s.box.x1 < x0 || s.box.x0 > x1 || s.box.y1 < y0 || s.box.y0 > y1) continue;
    let from = 0, to = long, cut = true; // the part of the way inside the shape
    for (const e of s.edges) { const p = (ax - e.ax) * e.uy - (ay - e.ay) * e.ux, q = ux * e.uy - uy * e.ux; if (Math.abs(q) < 1e-12) { if (p > 0) { cut = false; break; } } else if (q > 0) to = Math.min(to, -p / q); else from = Math.max(from, -p / q); if (from > to) { cut = false; break; } }
    if (cut || gapTo(s, ax, ay, G) < least || gapTo(s, bx, by, G) < least || s.points.some(([px, py]) => off(px, py) < least)) return false;
  }
  for (const w of hall.walls) {
    const a = (ax - w.ax) * w.uy - (ay - w.ay) * w.ux, b = (bx - w.ax) * w.uy - (by - w.ay) * w.ux, c = (w.ax - ax) * uy - (w.ay - ay) * ux, d = (w.bx - ax) * uy - (w.by - ay) * ux;
    if (a * b < 0 && c * d < 0) return false;
    if (off(w.ax, w.ay) < least) return false;
    for (const [px, py] of [[ax, ay], [bx, by]]) { const t = clamp((px - w.ax) * w.ux + (py - w.ay) * w.uy, 0, w.long); if (Math.hypot(px - w.ax - t * w.ux, py - w.ay - t * w.uy) < least) return false; }
  }
  return true;
}

// ---- collision ----
// The free point nearest to where the body wants to be. Everything it would touch becomes a half plane, and the nearest point that keeps to all of them is worked
// out exactly (the point itself, on one plane, or where two cross). So it slides along edges, rolls round corners, and in a corner it stands dead still.
function settle(hall, x0, y0, tx, ty, body, touch) {
  const planes = []; let x = tx, y = ty; touch.length = 0;
  for (let turn = 0; turn < 8; turn++) {
    let more = false;
    for (const s of hall.solids) if (!farFrom(s.box, x, y, body) && gapTo(s, x, y, G) < body - 1e-9) { planes.push({ nx: G.nx, ny: G.ny, c: G.nx * x + G.ny * y + body - G.d, thing: s }); more = true; }
    for (const w of hall.walls) if (gapToWall(w, x, y, G) < body - 1e-9 && G.d > -body) { planes.push({ nx: G.nx, ny: G.ny, c: G.nx * x + G.ny * y + body - G.d, thing: null }); more = true; }
    if (!more) { // free; where round corners are met, once more from here: a corner's own plane depends on where one stands
      for (let again = 0; again < 3 && planes.length; again++) {
        const here = []; for (const s of hall.solids) if (!farFrom(s.box, x, y, body + 0.005) && gapTo(s, x, y, G) < body + 0.005) here.push({ nx: G.nx, ny: G.ny, c: G.nx * x + G.ny * y + body - G.d, thing: s });
        for (const w of hall.walls) if (gapToWall(w, x, y, G) < body + 0.005) here.push({ nx: G.nx, ny: G.ny, c: G.nx * x + G.ny * y + body - G.d, thing: null });
        touch.length = 0; for (const p of here) if (p.nx * x + p.ny * y - p.c < 1e-6) touch.push(p);
        const found = nearestKept(here, tx, ty); if (!found || Math.hypot(found[0] - x, found[1] - y) < 1e-9 || Math.hypot(found[0] - tx, found[1] - ty) >= Math.hypot(x - tx, y - ty) || !isFree(hall, ...found, body - 1e-9)) break;
        [x, y] = found;
      }
      return [x, y];
    }
    const found = nearestKept(planes, tx, ty); if (!found) break;
    [x, y] = found;
  }
  return [x0, y0]; // no such point near by: stay, where it was free
}
function nearestKept(planes, tx, ty) {
  const kept = (x, y) => planes.every((p) => p.nx * x + p.ny * y >= p.c - 1e-9);
  let best = null, least = Infinity; const take = (x, y) => { const d = Math.hypot(x - tx, y - ty); if (d < least && kept(x, y)) { least = d; best = [x, y]; } };
  for (const p of planes) { const s = p.c - p.nx * tx - p.ny * ty; if (s > -1e-12) take(tx + s * p.nx, ty + s * p.ny); }
  if (best) return best; // (a point on one plane is never farther than where two cross)
  for (let i = 0; i < planes.length; i++) for (let j = i + 1; j < planes.length; j++) {
    const p = planes[i], q = planes[j], cross = p.nx * q.ny - p.ny * q.nx; if (Math.abs(cross) < 1e-6) continue;
    take((p.c * q.ny - q.c * p.ny) / cross, (q.c * p.nx - p.c * q.nx) / cross);
  }
  return best;
}
// Who walks nearly straight into a machine just beside its corner is led round it. Returns the direction along the edge, or null.
function roundTheCorner(hall, plane, x, y, wx, wy) {
  if (!plane.thing) return null;
  const tx = -plane.ny, ty = plane.nx, along = wx * tx + wy * ty; if (Math.abs(along) > 0.4) return null; // (sliding does it already)
  let low = Infinity, high = -Infinity; for (const [px, py] of plane.thing.points) { if ((px - x) * plane.nx + (py - y) * plane.ny < -BODY - 0.05) continue; const t = (px - x) * tx + (py - y) * ty; low = Math.min(low, t); high = Math.max(high, t); }
  const sign = high < SLIP && (-low >= high || along >= 0) ? 1 : -low < SLIP ? -1 : 0;
  if (!sign || sign * along < -0.12) return null;
  const past = (sign > 0 ? high : -low) + BODY + 0.02, bx = x + sign * tx * past, by = y + sign * ty * past; // only where there is a way past it
  return isFree(hall, bx, by) && isFree(hall, bx - plane.nx * BODY, by - plane.ny * BODY) ? [sign * tx, sign * ty] : null;
}

// ---- the visitor ----
export function create({ hall, at = null, reduced = false } = {}) {
  const state = {
    x: 0, y: 0, vx: 0, vy: 0, eye: hall.eye, yaw: 0, pitch: 0, // m, m/s, m above the floor of the hall, rad
    before: { x: 0, y: 0, eye: hall.eye, yaw: 0, pitch: 0, bob: 0 }, rest: 0, // the step before, and the time not stepped yet: `pose` stands between
    tick: 0, walked: 0, bob: 0, reduced,
    near: null,      // id of the machine or exhibit in reach
    at: null,        // id of the one whose spot one was taken to, until one walks off
    seat: null,      // { id, board: { x, y } } while sitting in a machine
    trip: null,      // while going by itself: { to, frames, index, free, nudge, up }
    events: [],      // of the last step: { type: 'arrive' | 'taken' | 'up' | 'near', id }
  };
  put(state, hall, at || hall.start); if (at?.at && hall.places.some((place) => place.id === at.at)) state.at = at.at; state.near = nearest(state, hall); return state;
}
const same = (state) => { Object.assign(state.before, { x: state.x, y: state.y, eye: state.eye, yaw: state.yaw, pitch: state.pitch, bob: state.bob }); };
// Stand here at once. A place that is no longer free (another layout, a rounded number) becomes the nearest free one.
export function put(state, hall, { x, y, yaw = 0, pitch = 0 }) {
  if (![x, y, yaw, pitch].every(Number.isFinite)) ({ x, y, yaw, pitch = 0 } = hall.start);
  [state.x, state.y] = freeSpot(hall, x, y); state.yaw = wrap(yaw); state.pitch = clamp(pitch, -PITCH_MOST, PITCH_MOST);
  Object.assign(state, { vx: 0, vy: 0, eye: hall.eye + floorAt(hall, state.x, state.y), trip: null, seat: null, at: null, rest: 0, bob: 0 }); same(state);
}
// at: the machine one was led to, so that who comes back from its project page is offered it again
export const saved = (state) => { const spot = state.seat ? state.seat.board : state; return { ...(state.at && state.at !== 'entrance' ? { at: state.at } : {}), x: +spot.x.toFixed(3), y: +spot.y.toFixed(3), yaw: +state.yaw.toFixed(4), pitch: +state.pitch.toFixed(4) }; };
export const floorAt = (hall, x, y) => { let up = 0; for (const s of hall.steps) if (!farFrom(s.box, x, y, 0) && gapTo(s, x, y, G) <= 0) up = Math.max(up, s.height); return up; };

// Looking is applied at once, between the steps, so that the picture never waits for one. While going by itself a little of it is no wish.
export function look(state, turn, up) {
  if (!turn && !up) return;
  const { trip } = state;
  if (trip && !trip.up) {
    trip.nudge[0] += turn; trip.nudge[1] += up; if (Math.hypot(...trip.nudge) < TAKE_OVER) return;
    [turn, up] = trip.nudge; state.events.length = 0; stopTrip(state);
  }
  state.yaw = wrap(state.yaw + turn); state.pitch = clamp(state.pitch + up, -PITCH_MOST, PITCH_MOST);
}

const TOUCH = [];
// input: { forward, side: -1..1 (forward and right are plus), fast: 0..1 }
export function step(state, input, hall) {
  state.events.length = 0; state.tick += 1; same(state);
  let forward = Number(input?.forward) || 0, side = Number(input?.side) || 0; const size = Math.hypot(forward, side), wish = size > 0.05;
  if (size > 1) { forward /= size; side /= size; }
  if (state.trip) { if (wish && !state.trip.up) stopTrip(state); if (state.trip) { ride(state, hall); return; } }
  if (state.seat) { if (wish) { getUp(state, hall); ride(state, hall); } return; }
  if (!wish) forward = side = 0;
  const speed = mix(WALK, FAST, clamp(Number(input?.fast) || 0, 0, 1)), sin = Math.sin(state.yaw), cos = Math.cos(state.yaw);
  const wx = (side * cos - forward * sin) * speed, wy = (side * sin + forward * cos) * speed, k = 1 - Math.exp(-STEP / (wish ? SPEED_UP : SLOW_DOWN));
  state.vx += (wx - state.vx) * k; state.vy += (wy - state.vy) * k;
  if (!wish && Math.hypot(state.vx, state.vy) < REST) state.vx = state.vy = 0;
  if (state.vx || state.vy) {
    const { x, y } = state; let [nx, ny] = settle(hall, x, y, x + state.vx * STEP, y + state.vy * STEP, BODY, TOUCH);
    if (wish && TOUCH.length === 1) {
      const strength = Math.hypot(wx, wy), way = roundTheCorner(hall, TOUCH[0], nx, ny, wx / strength, wy / strength);
      const more = way ? strength * SLIP_SHARE * STEP - ((nx - x) * way[0] + (ny - y) * way[1]) : 0; // (what it slides already counts)
      if (more > 0) [nx, ny] = settle(hall, x, y, nx + way[0] * more, ny + way[1] * more, BODY, TOUCH);
      else if (!way && TOUCH[0] && Math.abs(wx * TOUCH[0].ny - wy * TOUCH[0].nx) < REST && Math.hypot(nx - x, ny - y) < REST * STEP) { nx = x; ny = y; } // straight at a wall is standing, not creeping
    }
    let dx = nx - x, dy = ny - y; if (Math.abs(dx) + Math.abs(dy) < 1e-7) dx = dy = 0;
    state.x = x + dx; state.y = y + dy; state.vx = dx / STEP; state.vy = dy / STEP; state.walked += Math.hypot(dx, dy);
    if (dx || dy) state.at = null;
  }
  const height = hall.eye + floorAt(hall, state.x, state.y); state.eye = Math.abs(height - state.eye) < 1e-5 ? height : state.eye + (height - state.eye) * (1 - Math.exp(-STEP / RISE));
  state.bob = state.reduced ? 0 : BOB * Math.min(1, Math.hypot(state.vx, state.vy) / WALK) * Math.sin(2 * Math.PI * state.walked / PACE);
  if (state.tick % 8 === 0) reach(state, hall);
}
// Any frame time in, whole steps out. Returns the events of all its steps.
export function advance(state, input, seconds, hall) {
  const events = []; state.rest += clamp(seconds || 0, 0, FRAME_MOST);
  while (state.rest >= STEP - 1e-9) { state.rest = Math.max(0, state.rest - STEP); step(state, input, hall); if (state.events.length) events.push(...state.events); }
  return events;
}
// Where the camera is now.
export function pose(state) {
  const t = clamp(state.rest / STEP, 0, 1), b = state.before, led = state.trip && !state.trip.up;
  return { x: mix(b.x, state.x, t), y: mix(b.y, state.y, t), z: mix(b.eye + b.bob, state.eye + state.bob, t), yaw: led ? b.yaw + wrap(state.yaw - b.yaw) * t : state.yaw, pitch: led ? mix(b.pitch, state.pitch, t) : state.pitch };
}
// The same for three.js: camera.position.set(...position); camera.rotation.set(pitch, yaw, 0, 'YXZ')
export const toThree = ({ x, y, z, yaw, pitch }) => ({ position: [x, z, -y], yaw, pitch });
export const lookDirection = (yaw, pitch) => ({ x: -Math.sin(yaw) * Math.cos(pitch), y: Math.cos(yaw) * Math.cos(pitch), z: Math.sin(pitch) });
// The camera's upright opening in degrees for a picture's shape. Wide pictures show `across` degrees from side to side (the layout file); a phone on its side would then
// see a slit, an upright one from floor to ceiling: both are held.
export const lens = (aspect, across = 68) => clamp(2 * Math.atan(Math.tan(across * Math.PI / 360) / aspect) * 180 / Math.PI, 45, 74);

// ---- which one is in reach ----
export function nearest(state, hall) {
  let best = null, least = Infinity; const ahead = pick(hall, { x: state.x, y: state.y, z: hall.eye }, lookDirection(state.yaw, -0.04), true), faced = ahead?.place && ahead.distance < FACED ? ahead.place.id : null; // (who looks straight at the race car is not told about the racer beside his elbow)
  for (const place of hall.places) {
    const taken = place.id === state.at; if (!taken && farFrom(boxAround(place), state.x, state.y, REACH)) continue; // (taken: one was led to a place from where one sees all of it; it stays in reach until one walks off)
    let d = Infinity; for (const s of hall.solids) if (s.id === place.id) d = Math.min(d, gapTo(s, state.x, state.y, G));
    if (taken) d = Math.min(d, 0.4); if (d > REACH) continue;
    const off = Math.min(...[place.middle, place.look].map((p) => Math.abs(wrap(heading(p.x - state.x, p.y - state.y) - state.yaw)))); if (off > (faced && faced !== place.id && !taken ? REACH_ANGLE / 2 : REACH_ANGLE)) continue;
    const score = d + 0.8 * off - (place.id === state.near ? REACH_KEEP : 0); if (score < least) { least = score; best = place.id; }
  }
  return best;
}
const boxAround = (place) => (place.box ||= { x0: Math.min(...place.points.map(([x]) => x)), x1: Math.max(...place.points.map(([x]) => x)), y0: Math.min(...place.points.map(([, y]) => y)), y1: Math.max(...place.points.map(([, y]) => y)) });
function reach(state, hall) { const near = nearest(state, hall); if (near !== state.near) { state.near = near; state.events.push({ type: 'near', id: near }); } }

// The machine a solid belongs to, or null for furniture.
export const ownerOf = (hall, solid) => hall.places.find((place) => place.id === solid.id) || (solid.of && hall.places.find((place) => place.id === solid.of)) || null;
// What a ray from the eye meets first: the machines as upright boxes over their footprints, never their meshes. { id, place, distance } or null. `place` is null for furniture.
export function pick(hall, from, way, whole = false) { // (whole: with the air over a low seat, for what one faces)
  let best = null;
  for (const solid of hall.solids) for (const s of (!whole && solid.parts) || [solid]) {
    let a = 0, b = Infinity; const cut = (p, q) => { if (Math.abs(q) < 1e-12) { if (p > 0) b = -1; } else if (q > 0) b = Math.min(b, -p / q); else a = Math.max(a, -p / q); };
    for (const e of s.edges) cut((from.x - e.ax) * e.uy - (from.y - e.ay) * e.ux, way.x * e.uy - way.y * e.ux);
    cut(from.z - s.height, way.z); cut((s.base || 0) - from.z, -way.z);
    if (a <= b && (!best || a < best.distance)) best = { id: s.id, place: ownerOf(hall, solid), distance: a };
  }
  return best;
}

// ---- the way there ----
// Corners a body can turn round at, and which of them see each other. Worked out once for a hall (about 10 ms), when it is first needed or by calling this early.
export function graph(hall) {
  if (hall.graph) return hall.graph;
  const nodes = [], corner = (x, y, n1, n2) => {
    const turn = Math.acos(clamp(n1[0] * n2[0] + n1[1] * n2[1], -1, 1)), parts = Math.max(1, Math.ceil(turn / 1.75)), half = turn / parts / 2, from = Math.atan2(n1[1], n1[0]);
    for (let i = 0; i < parts; i++) for (const clear of [CLEAR, 0.012]) { // (the second only where the first does not fit)
      const a = from + half * (2 * i + 1), r = (BODY + clear) / Math.cos(half), px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (isFree(hall, px, py, BODY + 0.002)) { nodes.push([px, py]); break; }
    }
  };
  for (const s of hall.solids) s.edges.forEach((e, i) => { const p = s.edges[(i + s.edges.length - 1) % s.edges.length]; corner(e.ax, e.ay, [p.uy, -p.ux], [e.uy, -e.ux]); });
  hall.walls.forEach((w, i) => { const p = hall.walls[(i + hall.walls.length - 1) % hall.walls.length]; if (p.ux * w.uy - p.uy * w.ux < -1e-6) { const from = [-p.uy, p.ux], to = [-w.uy, w.ux]; corner(w.ax, w.ay, to, from); } });
  const links = nodes.map(() => []);
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if (isClear(hall, ...nodes[i], ...nodes[j], BODY)) { const d = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]); links[i].push([j, d]); links[j].push([i, d]); }
  return (hall.graph = { nodes, links });
}
// The shortest way a body can take, as corner points from a to b, both included; null if there is none.
export function findPath(hall, ax, ay, bx, by) {
  if (!isFree(hall, ax, ay) || !isFree(hall, bx, by)) return null;
  if (isClear(hall, ax, ay, bx, by, BODY)) return [[ax, ay], [bx, by]];
  const { nodes, links } = graph(hall), n = nodes.length, cost = new Array(n).fill(Infinity), from = new Array(n).fill(-1), done = new Array(n).fill(false), last = nodes.map(([x, y]) => (isClear(hall, x, y, bx, by, BODY) ? Math.hypot(x - bx, y - by) : Infinity));
  nodes.forEach(([x, y], i) => { if (isClear(hall, ax, ay, x, y, BODY)) cost[i] = Math.hypot(x - ax, y - ay); });
  let best = Infinity, end = -1;
  for (;;) {
    let i = -1; for (let k = 0; k < n; k++) if (!done[k] && cost[k] < best && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0) break; done[i] = true; if (cost[i] + last[i] < best) { best = cost[i] + last[i]; end = i; }
    for (const [j, d] of links[i]) if (cost[i] + d < cost[j]) { cost[j] = cost[i] + d; from[j] = i; }
  }
  if (end < 0) return null;
  const way = [[bx, by]]; for (let i = end; i >= 0; i = from[i]) way.unshift(nodes[i]); way.unshift([ax, ay]); return way;
}
// The nearest place where one can stand and from where the entrance can be reached.
export function freeSpot(hall, x, y) {
  const good = (px, py) => isFree(hall, px, py) && findPath(hall, px, py, hall.start.x, hall.start.y) !== null;
  if (good(x, y)) return [x, y];
  for (let r = 0.02; r < 40; r += r < 1 ? 0.03 : 0.12) for (let i = 0, n = 24; i < n; i++) { const a = i / n * 2 * Math.PI, px = x + r * Math.cos(a), py = y + r * Math.sin(a); if (good(px, py)) return [px, py]; }
  return [hall.start.x, hall.start.y];
}
// Where one arrives on free floor: the play spot itself, or beside the machine if one sits in it.
export function spotOf(hall, place) {
  if (!place.spot) { const inside = place.seated || !isFree(hall, place.stand.x, place.stand.y), [x, y] = freeSpot(hall, ...(inside && place.board ? [place.board.x, place.board.y] : [place.stand.x, place.stand.y])); place.spot = { x, y, inside }; }
  return place.spot;
}

// ---- where one sees all of it ----
// The play spot is for playing: as near as the hands need it. Who only wants to look, or has left a game, stands where the whole machine with its sign is in the
// picture. Of the free places round its front the one from which it fills the picture best, nothing stands before it, and the turn away from its front is least.
// view: { aspect, across } of the lens. { x, y, yaw, pitch }, or null if there is none (then the play spot has to do).
export function showOf(hall, place, { aspect = 1.6, across = 68 } = {}) {
  const key = Math.round(aspect * 20), kept = (place.shows ||= {}); if (kept[key] !== undefined) return kept[key];
  const own = hall.solids.filter((s) => ownerOf(hall, s) === place), high = Math.max(...own.map((s) => s.height)), corners = own.flatMap((s) => s.points), front = heading(place.look.x - place.stand.x, place.look.y - place.stand.y);
  const box = { x: (Math.min(...corners.map(([x]) => x)) + Math.max(...corners.map(([x]) => x))) / 2, y: (Math.min(...corners.map(([, y]) => y)) + Math.max(...corners.map(([, y]) => y))) / 2 };
  const tv = Math.tan(lens(aspect, across) * Math.PI / 360), th = tv * aspect, rated = [];
  for (let turn = -60; turn <= 60; turn += 10) for (let far = 1.2; far <= 6.6; far += 0.2) {
    const yaw = front + turn * Math.PI / 180, x = box.x + Math.sin(yaw) * far, y = box.y - Math.cos(yaw) * far; if (!isFree(hall, x, y, BODY + 0.04)) continue;
    const sin = Math.sin(yaw), cos = Math.cos(yaw), seen = corners.map(([px, py]) => { const dx = px - x, dy = py - y; return [cos * dx + sin * dy, cos * dy - sin * dx]; }); if (seen.some(([, ahead]) => ahead < 0.5)) continue;
    const wide = Math.max(...seen.map(([side, ahead]) => Math.abs(side) / ahead)) / th, near = Math.min(...seen.map(([, ahead]) => ahead)), top = Math.atan2(high + 0.08 - hall.eye, near), low = Math.atan2(0.45 - hall.eye, near); // from the knees of its front to the top of its sign
    const pitch = clamp((top + low) / 2 - 0.02, -0.3, 0.3), tall = Math.max(Math.tan(top - pitch), Math.tan(pitch - low) * 0.9) / tv, fill = Math.max(wide, tall); // (the plate at the lower edge may stand before its feet)
    rated.push({ x, y, yaw: wrap(yaw), pitch, cost: 3 * Math.max(0, fill - 0.94) + 0.7 * Math.max(0, 0.8 - fill) + 0.3 * Math.abs(turn) * Math.PI / 180 });
  }
  const clear = (one) => { let hit = 0; for (const [px, py, z] of [...corners.map(([a, b]) => [mix(a, box.x, 0.15), mix(b, box.y, 0.15), Math.min(1.2, high * 0.6)]), [box.x, box.y, high * 0.92], [box.x, box.y, 0.5]]) { const dx = px - one.x, dy = py - one.y, dz = z - hall.eye, met = pick(hall, { x: one.x, y: one.y, z: hall.eye }, { x: dx, y: dy, z: dz }); if (met && met.place !== place && met.distance < 0.98) hit++; } return hit; };
  let best = null; for (const one of rated.sort((a, b) => a.cost - b.cost).slice(0, 260)) { if (best && one.cost >= best.cost) break; const cost = one.cost + 0.22 * clear(one); if ((!best || cost < best.cost) && findPath(hall, one.x, one.y, hall.start.x, hall.start.y)) best = { ...one, cost }; }
  return (kept[key] = best && { x: best.x, y: best.y, yaw: best.yaw, pitch: best.pitch });
}

// ---- going by itself ----
// The corner points become one curve: rounded as far as a body still fits, in points about 4 cm apart. own: the machine one gets into, which is no obstacle then.
const fitsBeside = (hall, x, y, own) => hall.solids.every((s) => s.id === own || gapTo(s, x, y, G) >= BODY - 1e-6) && hall.walls.every((w) => gapToWall(w, x, y, G) >= BODY - 1e-6);
function curve(hall, points, own) {
  const line = [points[0]], run = (to) => { const [x, y] = line.at(-1), n = Math.ceil(Math.hypot(to[0] - x, to[1] - y) / 0.04); for (let i = 1; i <= n; i++) line.push([mix(x, to[0], i / n), mix(y, to[1], i / n)]); };
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i - 1], b = points[i], c = points[i + 1], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]); if (la < 1e-6 || lc < 1e-6) continue;
    let most = Math.min(1.1, 0.5 * la, 0.5 * lc), bend = null;
    for (let turn = 0; turn < 7 && most > 0.02; turn++, most *= 0.7) {
      const p = [b[0] + (a[0] - b[0]) / la * most, b[1] + (a[1] - b[1]) / la * most], q = [b[0] + (c[0] - b[0]) / lc * most, b[1] + (c[1] - b[1]) / lc * most];
      const n = Math.max(6, Math.ceil(most / 0.02)), arc = Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [mix(mix(p[0], b[0], t), mix(b[0], q[0], t), t), mix(mix(p[1], b[1], t), mix(b[1], q[1], t), t)]; });
      if (arc.every(([x, y]) => fitsBeside(hall, x, y, own))) { bend = arc; break; }
    }
    if (bend) { run(bend[0]); line.push(...bend.slice(1)); } else run(b);
  }
  run(points.at(-1)); return line;
}
// 0..1 of the way after t of the time: speeds up, keeps its speed, slows down for longer; no jerk at either end.
const ramp = (t) => t * t * t * (1 - t / 2); // the integral of smooth()
const EVEN = 1 - (TRIP.up + TRIP.down) / 2; // the share of its highest speed that a trip makes on average
export const glide = (t) => { const { up, down } = TRIP, whole = 1 - (up + down) / 2; t = clamp(t, 0, 1); return ((t < up ? up * ramp(t / up) : up / 2 + Math.min(t, 1 - down) - up) + (t > 1 - down ? down * (0.5 - ramp((1 - t) / down)) : 0)) / whole; };
// Softens a list without moving its ends.
function soften(list, half) {
  const n = list.length - 1, at = (i) => list[clamp(i, 0, n)], sum = [0]; for (let i = -half; i <= n + half; i++) sum.push(sum.at(-1) + at(i)); // (it stood still before, and does after)
  const soft = list.map((_, i) => (sum[i + 2 * half + 1] - sum[i]) / (2 * half + 1)), a = list[0] - soft[0], b = list[n] - soft[n];
  return soft.map((v, i) => v + a * (1 - smooth(4 * i / n)) + b * smooth(4 * i / n - 3));
}

// Go to a machine by itself. False if there is no such place or no way. cut: be there at once (reduced motion). Ends with the event 'arrive' at exactly the
// layout's play spot, looking at its look point, or at `to`, a pose on free floor (showOf).
export function go(state, hall, id, { cut = state.reduced, to = null } = {}) {
  let place = id === 'entrance' ? hall.entrance : hall.places.find((one) => one.id === id); if (!place) return false;
  if (to) place = { ...place, eye: hall.eye, stand: to, look: { x: to.x - 3 * Math.sin(to.yaw), y: to.y + 3 * Math.cos(to.yaw), z: hall.eye + floorAt(hall, to.x, to.y) + 3 * Math.tan(to.pitch) }, spot: { x: to.x, y: to.y, inside: false } };
  const spot = spotOf(hall, place), end = [place.stand.x, place.stand.y], out = leavingSeat(state, hall);
  if (state.seat?.id === id && !to) { state.events.length = 0; state.events.push({ type: 'arrive', id }); return true; }
  const from = out ? [out.board.x, out.board.y] : [state.x, state.y], way = findPath(hall, ...from, spot.x, spot.y); if (!way) return false;
  const lastEye = place.eye + floorAt(hall, ...end) * (spot.inside ? 0 : 1), last = { x: end[0], y: end[1], eye: lastEye, yaw: heading(place.look.x - end[0], place.look.y - end[1]), pitch: Math.atan2(place.look.z - lastEye, Math.hypot(place.look.x - end[0], place.look.y - end[1])) };
  if (!out && !spot.inside && Math.hypot(end[0] - state.x, end[1] - state.y) < 0.02 && Math.abs(wrap(last.yaw - state.yaw)) < 0.03) cut = true; // (there already)
  if (out) way.unshift([state.x, state.y]); if (spot.inside) way.push(end);
  const board = { x: spot.x, y: spot.y };
  if (cut) { Object.assign(state, last, { trip: null, vx: 0, vy: 0, bob: 0 }); state.events.length = 0; arrive(state, id, spot.inside ? { id, board } : null); same(state); state.rest = 0; return true; }
  const line = curve(hall, way, spot.inside ? id : null), far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = far.at(-1), seatFrom = spot.inside ? long - Math.hypot(end[0] - spot.x, end[1] - spot.y) : Infinity;
  const turn = Math.abs(wrap(last.yaw - state.yaw)); let seconds = clamp(Math.max(TRIP.fixed + TRIP.perMetre * long, long / (TRIP.speed * EVEN)), Math.min(TRIP.least, 0.4 + 0.4 * long + 0.25 * turn), TRIP.most), frames;
  let fastest = 0; for (let turnIndex = 0; ; turnIndex++) {
    frames = film(hall, state, { line, far, long, seatFrom, last, place, seconds, hold: seconds >= TRIP.most }); fastest = 0; for (let i = 1; i < frames.length; i++) fastest = Math.max(fastest, Math.abs(frames[i][3] - frames[i - 1][3]) / STEP);
    if (fastest <= TRIP.turn || seconds >= TRIP.most || turnIndex > 9) break; seconds = Math.min(TRIP.most, seconds * Math.min(1.4, fastest / TRIP.turn));
  }
  let free = frames.length; if (spot.inside) { free = frames.findIndex(([x, y], i) => i > 0 && !isFree(hall, x, y) && isFree(hall, frames[i - 1][0], frames[i - 1][1])); if (free < 0) free = frames.length; }
  let start = 0; if (out) { start = frames.findIndex(([x, y]) => isFree(hall, x, y)); if (start < 0) start = frames.length; }
  Object.assign(state, { seat: null, at: null, vx: 0, vy: 0, bob: 0, trip: { to: id, pose: to, frames, index: 0, start, free, board, inside: spot.inside, nudge: [0, 0], up: false, seconds: (frames.length - 1) * STEP, long, hurried: long / (seconds * EVEN) > TRIP.speed * 1.01 || fastest > TRIP.turn * 1.02 } }); // hurried: so far, or so far round, that 3.5 s are too short for a calm walk; the page then blinks instead (walk.js)
  if (out) state.trip.startBoard = { ...out.board }; return true;
}
// The trip that is on ends now, at its place.
export const jump = (state, hall) => !!state.trip && !state.trip.up && go(state, hall, state.trip.to, { cut: true, to: state.trip.pose });
// No faster than `most` from one step to the next, with both ends kept: what does not fit is turned earlier and later.
function held(list, most) { const out = [...list]; for (let i = 1; i < out.length; i++) out[i] = clamp(list[i], out[i - 1] - most, out[i - 1] + most); out[out.length - 1] = list.at(-1); for (let i = out.length - 2; i > 0; i--) out[i] = clamp(out[i], out[i + 1] - most, out[i + 1] + most); return out; }
// Every step of a trip: [x, y, eye, yaw, pitch]. The view follows the way ahead and turns to the machine as it comes near.
function film(hall, state, { line, far, long, seatFrom, last, place, seconds, hold }) {
  const n = Math.max(2, Math.round(seconds / STEP)), at = (s) => { if (s >= long) return line.at(-1); let a = 0, b = far.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= s) a = m; else b = m; } const t = far[b] > far[a] ? (s - far[a]) / (far[b] - far[a]) : 0; return [mix(line[a][0], line[b][0], t), mix(line[a][1], line[b][1], t)]; };
  let xs = [], ys = [], eyes = [], yaws = [], pitches = [], before = state.yaw;
  for (let i = 0; i <= n; i++) {
    const s = long * glide(i / n), [x, y] = at(s), sit = seatFrom < Infinity ? smooth((s - seatFrom) / (long - seatFrom)) : 0, left = long - s; xs.push(x); ys.push(y);
    eyes.push(mix(hall.eye + (s > seatFrom ? 0 : floorAt(hall, x, y)), last.eye, seatFrom < Infinity ? sit : i === n ? 1 : 0));
    // ahead: a point of the way 2.4 m on; near the end it moves on towards the machine
    const ahead = at(s + 2.4), over = Math.max(0, 2.4 - left), ex = place.look.x - last.x, ey = place.look.y - last.y, el = Math.hypot(ex, ey) || 1, px = ahead[0] + ex / el * over, py = ahead[1] + ey / el * over;
    const w = smooth((5.5 - left) / 4), dx = place.look.x - x, dy = place.look.y - y, there = heading(dx, dy), along = heading(px - x, py - y);
    let yaw = along + wrap(there - along) * w; yaw = before + wrap(yaw - before); before = yaw; yaws.push(yaw);
    pitches.push(w * Math.atan2(place.look.z - eyes[i], Math.max(0.6, Math.hypot(dx, dy))));
  }
  // the bends in the way softened as far as a body still fits
  for (const w of [16, 11, 7, 4]) { const u = soften(soften(xs, w), w), v = soften(soften(ys, w), w); if (u.every((x, i) => Math.hypot(x - xs[i], v[i] - ys[i]) < 1e-4 || fitsBeside(hall, x, v[i], seatFrom < Infinity ? place.id : null))) { xs = u; ys = v; break; } }
  // from the view one had into this one, the short way round
  const turnIn = clamp(Math.abs(wrap(yaws[Math.round(n * 0.3)] - state.yaw)) / 2.4, 0.3, 0.75) * n, half = yaws[Math.round(turnIn / 2)], lap = 2 * Math.PI * Math.round((half - state.yaw) / (2 * Math.PI));
  const soft = Math.round(0.055 * n), quint = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  yaws = soften(soften(held(yaws.map((yaw, i) => mix(state.yaw, yaw - lap, quint(i / turnIn))), (hold ? TRIP.turn : Infinity) * STEP), soft), soft); pitches = soften(soften(held(pitches.map((pitch, i) => mix(state.pitch, pitch, quint(i / turnIn))), 1.8 * STEP), soft), soft); eyes = soften(eyes.map((eye, i) => mix(state.eye, eye, quint(2 * i / turnIn))), 12);
  const frames = xs.map((x, i) => [x, ys[i], eyes[i], yaws[i], pitches[i]]); frames[n] = [last.x, last.y, last.eye, yaws[n] + wrap(last.yaw - yaws[n]), last.pitch]; frames[0] = [state.x, state.y, state.eye, state.yaw, state.pitch]; return frames;
}
// In a seat, or half way in or out of one: by which free place it goes on.
function leavingSeat(state, hall) { const { trip } = state; return state.seat || (trip && !isFree(hall, state.x, state.y) ? { board: trip.index < trip.start ? trip.startBoard : trip.board } : null); }
function arrive(state, id, seat) { state.at = id; state.near = id === 'entrance' ? null : id; state.seat = seat; state.events.push({ type: 'arrive', id }); }
function ride(state, hall) {
  const { trip } = state; trip.index += 1; const [x, y, eye, yaw, pitch] = trip.frames[Math.min(trip.index, trip.frames.length - 1)], done = trip.index >= trip.frames.length - 1;
  Object.assign(state, { x, y, eye, bob: 0 }); if (!trip.up) { state.yaw = done ? wrap(yaw) : yaw; state.pitch = pitch; }
  if (!done) return; state.trip = null;
  if (trip.up) { state.at = null; state.events.push({ type: 'up', id: trip.to }); reach(state, hall); } else arrive(state, trip.to, trip.inside ? { id: trip.to, board: trip.board } : null);
}
// The visitor takes over. On free floor that is all, and the walk goes on with the speed there was; half way into (or out of) a seat it leads to the free floor beside it.
function stopTrip(state) {
  const { trip } = state; if (!trip) return; const [a, b] = [trip.frames[Math.max(0, trip.index - 1)], trip.frames[trip.index]], vx = (b[0] - a[0]) / STEP, vy = (b[1] - a[1]) / STEP, k = Math.min(1, FAST / (Math.hypot(vx, vy) || 1));
  state.yaw = wrap(state.yaw); state.trip = null; state.events.push({ type: 'taken', id: trip.to });
  if (trip.index >= trip.free) state.trip = leading(state, trip.to, trip.board); else if (trip.index < trip.start) state.trip = leading(state, trip.to, trip.startBoard); else { state.vx = vx * k; state.vy = vy * k; }
}
function leading(state, id, board, eye = EYE) {
  const n = Math.round(GET_UP / STEP); return { to: id, up: true, index: 0, start: 0, free: 0, board, inside: false, nudge: [0, 0], seconds: GET_UP, long: Math.hypot(board.x - state.x, board.y - state.y),
    frames: Array.from({ length: n + 1 }, (_, i) => { const t = smooth(i / n); return [mix(state.x, board.x, t), mix(state.y, board.y, t), mix(state.eye, eye, t), state.yaw, state.pitch]; }) };
}
// Out of the seat, to the free floor beside the machine: before walking on, and when a play is left.
export function getUp(state, hall, { cut = state.reduced } = {}) {
  if (!state.seat) return; const { id, board } = state.seat; state.seat = null; state.vx = state.vy = 0;
  state.trip = leading(state, id, board, hall.eye + floorAt(hall, board.x, board.y));
  if (cut) { state.trip.index = state.trip.frames.length - 1; ride(state, hall); same(state); }
}
// The trip is broken off without the visitor's doing (a play closes the hall, a dialog opens).
export const stop = (state) => { if (state.trip && !state.trip.up) stopTrip(state); state.vx = state.vy = 0; };
