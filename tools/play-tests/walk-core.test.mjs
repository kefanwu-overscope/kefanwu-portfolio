// Walking through the hall: play/20270204/walk/walk-core.js and walk-hall.js. The hall is the designer's own layout file, the one the page reads; nothing in here
// names a machine or a coordinate, so a new layout needs no change here. WALK_LAYOUT=<path> tests another file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as W from '../../play/20270204/walk/walk-core.js';
import { readHall, placeOf } from '../../play/20270204/walk/walk-hall.js';

const layout = JSON.parse(readFileSync(process.env.WALK_LAYOUT || new URL('../studio-play-20270119/hall/layout.json', import.meta.url), 'utf8'));
const hall = readHall(layout), { STEP, BODY } = W, NONE = {}, AHEAD = { forward: 1 };
const chance = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const near = (a, b, most, text = '') => assert.ok(Math.abs(a - b) <= most, `${text} ${a} is not within ${most} of ${b}`);
const open = (within) => { const at = within || hall; return { ...at, solids: [], steps: [], places: [], graph: null, walls: [[-90, -90], [90, -90], [90, 90], [-90, 90]].map(([ax, ay], i, all) => { const [bx, by] = all[(i + 1) % 4], long = 180; return { ax, ay, bx, by, long, ux: (bx - ax) / long, uy: (by - ay) / long }; }) }; };
const free = (where, random) => { for (;;) { const x = where.box.x0 + random() * (where.box.x1 - where.box.x0), y = where.box.y0 + random() * (where.box.y1 - where.box.y0); if (W.isFree(where, x, y)) return { x, y, yaw: random() * 6.283 - 3.1416, pitch: 0 }; } };
const put = (state, spot) => { Object.assign(state, spot, { vx: 0, vy: 0, trip: null, seat: null, rest: 0 }); };
const hold = (state, input, seconds, where = hall, watch) => { for (let i = 0, n = Math.round(seconds / STEP); i < n; i++) { W.step(state, input, where); watch?.(state, i); } return state; };
// A visitor who does anything: walks, runs, turns, stops, changes the mind every so often.
const wanderer = (random) => { let left = 0, input = NONE, turn = 0; return (state) => { if (--left < 0) { left = 10 + random() * 150; const a = random() * 6.283, size = random() < 0.12 ? 0 : 0.3 + 0.7 * random(); input = { forward: Math.cos(a) * size, side: Math.sin(a) * size, fast: random() < 0.5 ? 1 : 0 }; turn = random() < 0.6 ? 0 : (random() - 0.5) * 0.06; } W.look(state, turn, 0); return input; }; };

test('the hall: every place is read, every spot is on free floor, and a visitor there is offered that machine', () => {
  const shown = layout.items.filter((item) => item.project && (item.play || item.look)); assert.equal(hall.places.length, shown.length); assert.ok(hall.places.filter((place) => place.kind === 'game').length >= 11);
  assert.ok(W.isFree(hall, hall.start.x, hall.start.y));
  for (const place of hall.places) {
    const spot = W.spotOf(hall, place), given = place.seated ? place.board : place.stand; assert.ok(W.isFree(hall, spot.x, spot.y), place.id); assert.deepEqual([spot.x, spot.y], [given.x, given.y], `${place.id}: the layout's spot is not free floor`);
    const state = W.create({ hall }); assert.ok(W.go(state, hall, place.id, { cut: true })); assert.equal(state.near, place.id); if (!place.seated) assert.equal(W.nearest(state, hall), place.id, place.id);
    assert.equal(placeOf(hall, place.id), place); assert.ok(placeOf(hall, place.key));
  }
  assert.equal(readHall(layout, { names: (item) => ({ name: `N ${item.project}` }) }).places[0].name, `N ${hall.places[0].key}`, 'names come from the table that is handed in');
});
test('axes: into the hall is -z in three.js, to the right is +x, and turning left is plus', () => {
  const state = W.create({ hall: open(), at: { x: 0, y: 0, yaw: 0 } }), ground = open(); hold(state, AHEAD, 1, ground); const [x, , z] = W.toThree(W.pose(state)).position; near(x, 0, 1e-9); assert.ok(z < -1.5);
  put(state, { x: 0, y: 0 }); hold(state, { side: 1 }, 1, ground); assert.ok(state.x > 1.5); put(state, { x: 0, y: 0 }); W.look(state, Math.PI / 2, 0); hold(state, AHEAD, 1, ground); assert.ok(state.x < -1.5); near(state.y, 0, 1e-9);
  near(W.heading(...layout.entrance.direction), hall.start.yaw, 1e-12);
});
test('feel: nine tenths of the speed within a fifth of a second, at rest within a hand\'s breadth, both speeds exact, sideways and slanting no faster', () => {
  const ground = open(), state = W.create({ hall: ground, at: { x: 0, y: 0, yaw: 0 } }); let reached = 0; hold(state, AHEAD, 1, ground, (s, i) => { if (!reached && Math.hypot(s.vx, s.vy) > 0.9 * W.WALK) reached = i * STEP; }); assert.ok(reached > 0.1 && reached < 0.21, `${reached}`);
  near(Math.hypot(state.vx, state.vy), W.WALK, 0.001); const from = state.y; let still = 0; hold(state, NONE, 1, ground, (s, i) => { if (!still && s.vx === 0 && s.vy === 0) still = i * STEP; }); assert.ok(state.y - from > 0.08 && state.y - from < 0.16, `${state.y - from}`); assert.ok(still > 0 && still < 0.35, `${still}`);
  hold(state, { forward: 1, fast: 1 }, 1, ground); near(Math.hypot(state.vx, state.vy), W.FAST, 0.001); hold(state, { forward: 1, side: 1 }, 1, ground); near(Math.hypot(state.vx, state.vy), W.WALK, 0.001); hold(state, { forward: 0.5 }, 1, ground); near(Math.hypot(state.vx, state.vy), W.WALK / 2, 0.001);
});
test('any frame rate walks the same way, also an uneven one; a frame of 5 s counts as a hitch', () => {
  const ground = open(), far = [], random = chance(3); const frames = [() => 1 / 240, () => 1 / 144, () => 1 / 75, () => 1 / 60, () => 1 / 30, () => 1 / 12, () => 1 / 4, () => 0.004 + 0.08 * random()];
  for (const frame of frames) { const state = W.create({ hall: ground, at: { x: 0, y: 0, yaw: 0.4 } }); let time = 0; while (time < 6 - 1e-9) { const dt = Math.min(frame(), 6 - time); W.advance(state, AHEAD, dt, ground); time += dt; } const p = W.pose(state); far.push(Math.hypot(p.x, p.y)); }
  for (const one of far) near(one, far[0], 1e-6); const state = W.create({ hall: ground }); W.advance(state, AHEAD, 5, ground); assert.ok(state.tick <= Math.ceil(W.FRAME_MOST / STEP));
});
test('the picture stands between the steps: at 144, 75 and 50 pictures a second every one moves on by the same', () => {
  for (const rate of [144, 75, 50]) { const ground = open(), state = W.create({ hall: ground, at: { x: 0, y: 0, yaw: 0 } }), ys = []; for (let i = 0; i < 2 * rate; i++) { W.advance(state, AHEAD, 1 / rate, ground); ys.push(W.pose(state).y); } for (let i = rate; i < ys.length; i++) near((ys[i] - ys[i - 1]) * rate, W.WALK, 0.002); }
});
test('looking shows at once, without a step, and stops before one looks through one\'s own feet', () => {
  const state = W.create({ hall }), before = W.pose(state); W.look(state, 0.1, 0.05); const after = W.pose(state); near(after.yaw - before.yaw, 0.1, 1e-12); near(after.pitch - before.pitch, 0.05, 1e-12); assert.equal(state.tick, 0);
  W.look(state, 0, 9); assert.equal(state.pitch, W.PITCH_MOST); W.look(state, 100, -99); assert.equal(state.pitch, -W.PITCH_MOST); assert.ok(Math.abs(state.yaw) <= Math.PI + 1e-9);
});
test('the eye goes softly up on a step in the floor; the head hardly moves, and not at all under reduced motion', () => {
  for (const flat of [true, false]) { const ground = open(), state = W.create({ hall: ground, reduced: flat }); let low = 9, high = 0; hold(state, AHEAD, 3, ground, (s) => { const { z } = W.pose(s); low = Math.min(low, z); high = Math.max(high, z); }); assert.ok(flat ? high === low : high - low < 0.011 && high > low, `${high - low}`); }
  for (const rise of hall.steps) { const place = hall.places.map((p) => W.spotOf(hall, p)).find((s) => W.floorAt(hall, s.x, s.y) === 0); assert.ok(place); let jump = 0, before = null; const state = W.create({ hall }); const [cx, cy] = [(rise.box.x0 + rise.box.x1) / 2, (rise.box.y0 + rise.box.y1) / 2]; const [x, y] = W.freeSpot(hall, cx, cy); if (!W.floorAt(hall, x, y)) continue; put(state, { x, y }); hold(state, NONE, 1); near(state.eye, W.EYE + rise.height, 1e-6); put(state, { x: hall.start.x, y: hall.start.y }); hold(state, NONE, 1, hall, (s) => { if (before !== null) jump = Math.max(jump, Math.abs(s.eye - before)); before = s.eye; }); assert.ok(jump < 0.013); near(state.eye, W.EYE, 1e-6); }
});

// ---- collision ----
const canLeave = (state, where) => { for (let i = 0; i < 16; i++) { const probe = W.create({ hall: where, at: where.start }); put(probe, { x: state.x, y: state.y, yaw: i * Math.PI / 8 }); hold(probe, AHEAD, 0.5, where); if (Math.hypot(probe.x - state.x, probe.y - state.y) > 0.25) return true; } return false; };
test('3,000 random walks: never in a machine, never outside, never faster than running, never stuck', () => {
  const random = chance(11); let steps = 0, touched = 0;
  for (let n = 0; n < 3000; n++) {
    const state = W.create({ hall, at: hall.start }), player = wanderer(random); put(state, free(hall, random));
    for (let i = 0; i < 600; i++) { const { x, y } = state; W.step(state, player(state), hall); steps++; const left = W.room(hall, state.x, state.y); if (left < BODY + 0.001) touched++; if (!(left >= BODY - 1e-6)) assert.fail(`walk ${n}, step ${i}: ${left} at ${state.x}, ${state.y}`); if (!(Math.hypot(state.x - x, state.y - y) <= W.FAST * STEP * 1.05)) assert.fail(`a jump of ${Math.hypot(state.x - x, state.y - y)}`); }
    if (n % 5 === 0) assert.ok(canLeave(state, hall), `stuck at ${state.x}, ${state.y}`);
  }
  assert.ok(touched > steps * 0.05, 'the walks did meet the machines'); assert.equal(steps, 1.8e6);
});
test('whoever keeps walking into a wall, a machine or a corner slides on or stands: no shaking, not by a hair', () => {
  const random = chance(5); let stood = 0;
  for (let n = 0; n < 2500; n++) {
    const state = W.create({ hall, at: hall.start }); put(state, free(hall, random)); const input = { forward: 1, fast: n % 2 }; hold(state, input, 7); let far = 0; const from = [state.x, state.y]; let before = null, turns = 0;
    hold(state, input, 0.5, hall, (s) => { const d = [s.x - s.before.x, s.y - s.before.y]; far += Math.hypot(...d); if (before && d[0] * before[0] + d[1] * before[1] < 0 && Math.min(Math.hypot(...d), Math.hypot(...before)) > 1e-5) turns++; before = d; });
    assert.ok(turns < 2, `goes to and fro at ${from}`) /* (once is rolling round a corner into a wall that leads back) */; const net = Math.hypot(state.x - from[0], state.y - from[1]); if (far < 1e-3) { stood++; far = 0; hold(state, input, 0.5, hall, (s) => { far += Math.abs(s.x - s.before.x) + Math.abs(s.y - s.before.y); }); assert.equal(far, 0); assert.equal(state.vx, 0); assert.equal(state.vy, 0); } else assert.ok(net > far * 0.6, `${net} of ${far}`);
  }
  assert.ok(stood > 500, `${stood}`);
});
test('corners do not hold anyone: from every side, straight at the corner of every machine or a little beside it, one gets past or stands in a real pocket', () => {
  let tried = 0, past = 0; const stuck = [];
  for (const solid of hall.solids) solid.points.forEach(([px, py], i) => {
    const before = solid.edges[(i + solid.edges.length - 1) % solid.edges.length], after = solid.edges[i];
    for (const [e, sign] of [[before, 1], [after, -1]]) for (const beside of [0.0, 0.05, 0.14]) { // walks straight into this edge, `beside` metres before its end
      const nx = e.uy, ny = -e.ux, x = px - sign * e.ux * beside + nx * 1, y = py - sign * e.uy * beside + ny * 1; if (!W.isFree(hall, x, y, BODY)) continue;
      const wide = [px + sign * e.ux * (2 * BODY + 0.1), py + sign * e.uy * (2 * BODY + 0.1)]; if (!W.isFree(hall, px + sign * e.ux * (BODY + 0.05), py + sign * e.uy * (BODY + 0.05)) || !W.insideOutline(hall, ...wide)) continue;
      const state = W.create({ hall, at: hall.start }); put(state, { x, y, yaw: W.heading(-nx, -ny) }); hold(state, AHEAD, 2.5); tried++; const gone = (state.x - px) * -nx + (state.y - py) * -ny; if (gone > 0.2) past++; else stuck.push([solid.id, i, beside]);
    }
  });
  assert.ok(tried > 100, `${tried}`); assert.ok(past > tried * 0.93, `${past} of ${tried}: ${JSON.stringify(stuck.slice(0, 12))}`);
});

// ---- the way there ----
const cell = 0.25, reachable = (where, from) => { // every quarter metre one can walk to
  const key = (i, j) => `${i},${j}`, at = (i, j) => [from.x + i * cell, from.y + j * cell], seen = new Set([key(0, 0)]), queue = [[0, 0]], spots = []; while (queue.length) { const [i, j] = queue.pop(); spots.push(at(i, j)); for (const [a, b] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]]) if (!seen.has(key(a, b)) && [0.25, 0.5, 0.75, 1].every((t) => { const [x, y] = at(i + (a - i) * t, j + (b - j) * t); return W.isFree(where, x, y); })) { seen.add(key(a, b)); queue.push([a, b]); } } return spots;
};
// How far it is to a spot from anywhere, found another way than findPath does: Dijkstra over a grid of 10 cm, sixteen directions.
const shortest = (where, end, cell = 0.1) => {
  const { x0, x1, y0, y1 } = where.box, nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1, far = new Float64Array(nx * ny).fill(Infinity), ok = new Uint8Array(nx * ny), rings = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) ok[j * nx + i] = W.room(where, x0 + i * cell, y0 + j * cell) >= BODY - 0.03;
  const steps = []; for (const [a, b] of [[1, 0], [1, 1], [2, 1], [1, 2]]) for (const [s, t] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { steps.push([a * s, b * t, Math.hypot(a, b)], [b * s, a * t, Math.hypot(a, b)]); }
  const put = (d, at) => { const k = Math.floor(d * 4); (rings[k] ||= []).push(at); }, begin = Math.round((end.y - y0) / cell) * nx + Math.round((end.x - x0) / cell); far[begin] = 0; ok[begin] = 1; put(0, begin);
  for (let k = 0; k < rings.length; k++) for (const at of rings[k] || []) { const i = at % nx, j = (at - i) / nx, d = far[at]; if (Math.floor(d * 4) < k) continue; for (const [a, b, long] of steps) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= ny || !ok[v * nx + u] || !ok[Math.round(j + b / 2) * nx + Math.round(i + a / 2)]) continue; const to = d + long; if (to < far[v * nx + u] - 1e-9) { far[v * nx + u] = to; put(to, v * nx + u); } } }
  return (x, y) => { const i = Math.round((x - x0) / cell), j = Math.round((y - y0) / cell); let least = Infinity; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) least = Math.min(least, (far[(j + b) * nx + i + a] ?? Infinity) * cell + 0.1); return least; };
};
const walkable = (where, path) => { for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.05); for (let k = 0; k <= n; k++) if (W.room(where, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) < BODY - 2e-6) return false; } return true; };
test('from everywhere to every machine there is a way, a body fits along it, and it is no detour', () => {
  const spots = reachable(hall, hall.start); assert.ok(spots.length > 2000, `${spots.length}`); let ways = 0;
  for (const place of hall.places) { const end = W.spotOf(hall, place), far = shortest(hall, end); // (the machines stand in rows: some ways round are long, so a way is held against the shortest there is)
    spots.forEach(([x, y], i) => { const way = W.findPath(hall, x, y, end.x, end.y); assert.ok(way, `${place.id} from ${x}, ${y}`); ways++; if (i % 9 === 0) { assert.ok(walkable(hall, way)); const long = way.reduce((s, p, k) => s + (k ? Math.hypot(p[0] - way[k - 1][0], p[1] - way[k - 1][1]) : 0), 0), least = far(x, y); assert.ok(long < least * 1.15 + 0.5, `${place.id}: ${long} for ${least}`); } }); }
  assert.ok(ways > 30000, `${ways}`);
});
test('the plate names what one faces: the race car seen from beside HOT LAP is not called HOT LAP; along the racers each is named', () => {
  const at = (x, y, degrees) => { const s = W.create({ hall }); W.put(s, hall, { x, y, yaw: degrees * Math.PI / 180 }); return W.nearest(s, hall); };
  assert.notEqual(at(0.12, 5.6, 0), 'hot-lap'); assert.equal(at(0.12, 5.6, 50), 'hot-lap'); assert.equal(at(0.1, 7.6, 0), 'full-throttle'); assert.equal(at(-1.8, 4.2, 0), 'hot-lap'); assert.equal(at(-3.5, 4.1, 0), 'cone-rush');
});
test('going by itself: from anywhere, with any view, within 3.5 s, smooth, past everything, and it ends exactly at the play spot', () => {
  const random = chance(21); let trips = 0, sharp = 0; const times = [];
  for (let n = 0; n < 1200; n++) {
    const place = hall.places[n % hall.places.length], state = W.create({ hall, at: hall.start }); put(state, { ...free(hall, random), pitch: random() - 0.5 }); const begin = { ...state }; if (!W.findPath(hall, state.x, state.y, hall.start.x, hall.start.y)) continue;
    assert.ok(W.go(state, hall, place.id)); const { frames, free: inside, seconds, long, hurried } = state.trip; trips++; /* hurried: the page shows the first fifth of a second of it only */ if (!hurried) times.push(seconds); assert.ok(seconds <= W.TRIP.most + 1e-9 && (seconds >= W.TRIP.least - STEP || long < 1.6), `${seconds} s for ${long} m`);
    assert.deepEqual(frames[0].slice(0, 2), [begin.x, begin.y]); let was = null, arrived = 0, k = 0, bend = 0;
    while (state.trip) {
      const f = frames[k], g = frames[k + 1]; if (g) { const d = [0, 1, 2, 3, 4].map((i) => (g[i] - f[i]) / STEP); assert.ok(Math.hypot(d[0], d[1]) < 11.5, `${Math.hypot(d[0], d[1])} m/s`); assert.ok(hurried || Math.hypot(d[0], d[1]) < W.TRIP.speed * 1.1, `${Math.hypot(d[0], d[1])} m/s`); assert.ok(Math.abs(d[3]) < (hurried ? 3.4 : W.TRIP.turn * 1.2), `turns ${d[3]} rad/s in ${seconds} s to ${place.id}`); assert.ok(Math.abs(d[4]) < 3 && Math.abs(d[2]) < 2.6, `${d}`); if (was) bend = Math.max(bend, Math.hypot(d[0] - was[0], d[1] - was[1]) / STEP); if (was) assert.ok(Math.hypot(d[0] - was[0], d[1] - was[1]) / STEP < 180 && Math.abs(d[3] - was[3]) / STEP < 35, `a jerk at ${k} of ${frames.length}: ${Math.hypot(d[0] - was[0], d[1] - was[1]) / STEP}, ${(d[3] - was[3]) / STEP}`); was = d; }
      W.step(state, NONE, hall); k++; if (k < inside) assert.ok(W.room(hall, state.x, state.y) >= BODY - 2e-6); arrived += state.events.filter((e) => e.type === 'arrive').length;
    }
    if (bend > 110) sharp++; // (m/s2: a corner so tight that it cannot be rounded further, on one of the longest ways)
    assert.equal(arrived, 1); assert.equal(state.x, place.stand.x); assert.equal(state.y, place.stand.y); near(state.eye, place.eye + (place.seated ? 0 : W.floorAt(hall, state.x, state.y)), 1e-9); near(W.wrap(state.yaw - W.heading(place.look.x - state.x, place.look.y - state.y)), 0, 1e-9); assert.equal(state.at, place.id); assert.equal(!!state.seat, place.seated);
  }
  assert.ok(sharp < trips * 0.02, `${sharp} of ${trips} ways have a sharp corner`); assert.ok(trips > 1150); times.sort((a, b) => a - b); assert.ok(times.length > trips * 0.4 && times[times.length >> 1] < 3.0 /* 2.95 since the CFD and SMELLY stands left (2026-12-30): both were short ways; no way to another machine got longer */, `${times.length} of ${trips} are walked, ${times[times.length >> 1]} s in the middle`);
});
test('any walking takes over in the same step, looking after a few pixels; the body is on free floor or on its way there, and nothing jumps', () => {
  const random = chance(8); let seats = 0;
  for (let n = 0; n < 900; n++) {
    const place = hall.places[n % hall.places.length], state = W.create({ hall }); put(state, { ...hall.start }); W.go(state, hall, place.id); const { frames, free: inside, board } = state.trip, when = Math.floor(random() * (frames.length - 1)); for (let i = 0; i < when; i++) W.step(state, NONE, hall);
    const at = { x: state.x, y: state.y, eye: state.eye }; if (n % 3) W.step(state, { forward: random() < 0.5 ? 1 : -1, side: random() - 0.5 }, hall); else { W.look(state, 0.03, 0); assert.ok(state.trip, 'a caught mouse is never quite still'); W.look(state, 0.04, 0.01); if (when < inside) assert.equal(state.trip, null); assert.deepEqual([state.x, state.y], [at.x, at.y]); }
    assert.ok(Math.hypot(state.x - at.x, state.y - at.y) <= W.FAST * STEP * 1.05); assert.ok(!state.trip || state.trip.up, 'no longer led'); if (state.trip) { seats++; hold(state, AHEAD, W.GET_UP); near(state.eye, W.EYE, 0.02); assert.ok(Math.hypot(state.x - board.x, state.y - board.y) < 0.2); }
    const { yaw } = state; assert.ok(W.isFree(hall, state.x, state.y)); hold(state, { forward: 1, fast: 1 }, 1, hall, (s) => assert.ok(W.isFree(hall, s.x, s.y))); assert.equal(state.yaw, yaw);
  }
  assert.ok(seats > 10, `${seats}`);
});
test('a seat: one sits at the eye height of the layout, looks round, gets up beside it, and goes on to another machine from there', () => {
  const seats = hall.places.filter((place) => place.seated); assert.ok(seats.length);
  for (const place of seats) {
    const state = W.create({ hall }); W.go(state, hall, place.id); hold(state, NONE, W.TRIP.most + 0.1); assert.equal(state.seat.id, place.id); near(state.eye, place.eye, 1e-9); hold(state, NONE, 1); assert.equal(state.seat.id, place.id); assert.deepEqual(W.saved(state).x, +place.board.x.toFixed(3));
    W.getUp(state, hall); hold(state, NONE, W.GET_UP + 0.05); assert.equal(state.seat, null); near(state.x, place.board.x, 1e-9); near(state.eye, W.EYE, 1e-6); W.getUp(state, hall); assert.equal(state.trip, null, 'harmless when standing');
    W.go(state, hall, place.id, { cut: true }); const other = hall.places.find((one) => one.id !== place.id && one.seated) || hall.places.at(-1); assert.ok(W.go(state, hall, other.id)); const { start } = state.trip; assert.ok(start > 0); hold(state, NONE, W.TRIP.most + 0.1, hall, () => {}); assert.equal(state.at, other.id);
    W.go(state, hall, place.id, { cut: true }); W.go(state, hall, other.id); hold(state, NONE, 0.05); W.step(state, AHEAD, hall); assert.ok(state.trip.up); hold(state, NONE, 0.5); near(Math.hypot(state.x - place.board.x, state.y - place.board.y), 0, 0.02);
  }
});
test('reduced motion: a cut, there at once, nothing in between', () => {
  for (const place of hall.places) { const state = W.create({ hall, reduced: true }); assert.ok(W.go(state, hall, place.id)); assert.equal(state.trip, null); const p = W.pose(state); assert.deepEqual([p.x, p.y], [place.stand.x, place.stand.y]); assert.deepEqual(state.events.map((e) => e.type), ['arrive']); if (place.seated) { W.getUp(state, hall); assert.equal(state.trip, null); near(state.x, place.board.x, 1e-9); near(state.y, place.board.y, 1e-9); } }
});
test('a saved place comes back; one that is no longer free becomes the nearest free one; nonsense becomes the entrance', () => {
  const random = chance(4), state = W.create({ hall }); for (let n = 0; n < 40; n++) { put(state, free(hall, random)); if (!W.findPath(hall, state.x, state.y, hall.start.x, hall.start.y)) continue; const kept = JSON.parse(JSON.stringify(W.saved(state))), other = W.create({ hall, at: kept }); assert.ok(Math.hypot(other.x - state.x, other.y - state.y) < 0.03); near(W.wrap(other.yaw - state.yaw), 0, 1e-3); }
  for (const solid of hall.solids) { const [x, y] = [(solid.box.x0 + solid.box.x1) / 2, (solid.box.y0 + solid.box.y1) / 2]; W.put(state, hall, { x, y }); assert.ok(W.isFree(hall, state.x, state.y)); assert.ok(Math.hypot(state.x - x, state.y - y) < 3); }
  W.put(state, hall, { x: 500, y: -90 }); assert.ok(W.isFree(hall, state.x, state.y)); W.put(state, hall, { x: NaN, y: 1 }); assert.deepEqual([state.x, state.y], [hall.start.x, hall.start.y]);
  assert.equal(JSON.stringify(JSON.parse(JSON.stringify(state))), JSON.stringify(state)); assert.equal(W.go(state, hall, 'no such'), false);
});
test('pointing: from each spot the middle of the view meets that machine, and the nearer of two hides the other', () => {
  for (const place of hall.places) { const state = W.create({ hall }); W.go(state, hall, place.id, { cut: true }); const p = W.pose(state), hit = W.pick(hall, p, W.lookDirection(p.yaw, p.pitch)); assert.equal(hit?.id, place.id); assert.equal(hit.place, place); }
  const random = chance(9); for (let n = 0; n < 300; n++) { const at = free(hall, random), way = W.lookDirection(at.yaw, 0), hit = W.pick(hall, { ...at, z: 1 }, way); if (!hit) continue; const before = hit.distance - 0.01; for (const t of [0.2, 0.5, 0.9, 1]) assert.ok(hall.solids.every((s) => !s.edges.every((e) => (at.x + way.x * before * t - e.ax) * e.uy - (at.y + way.y * before * t - e.ay) * e.ux < 0))); }
  assert.equal(W.pick(hall, { x: 0, y: 1, z: 1.6 }, { x: 0, y: 0, z: 1 }), null);
});
test('pointing: under the lamp of the pool table one meets the machine behind it, on the cloth and on the lamp the table', () => {
  const from = { x: -4.3, y: 13.4, z: 1.65 }, to = (x, y, z) => { const v = [x - from.x, y - from.y, z - from.z], l = Math.hypot(...v); return { x: v[0] / l, y: v[1] / l, z: v[2] / l }; }, hit = (...at) => W.pick(hall, from, to(...at))?.id;
  assert.equal(hit(-4.45, 20.6, 1.2), 'last-cone-standing'); assert.equal(hit(-4, 16.95, 0.85), 'pool-sniper'); assert.equal(hit(-4, 16.3, 1.95), 'pool-sniper'); assert.equal(W.pick(hall, from, to(-4.45, 20.6, 1.2), true)?.id, 'pool-sniper');
});
test('the lens: 68 degrees across on a computer, no slit on a phone on its side, no fish-eye on an upright one', () => {
  const across = (aspect) => 2 * Math.atan(Math.tan(W.lens(aspect) * Math.PI / 360) * aspect) * 180 / Math.PI; near(across(1440 / 900), 68, 0.01); assert.ok(W.lens(844 / 390) >= 45 && across(844 / 390) < 88); assert.ok(W.lens(390 / 844) <= 74 && across(390 / 844) > 36);
});

// ---- other halls ----
test('300 made-up halls, crowded, with overlapping machines, wedges, slits and an outline with inner corners: the same holds', () => {
  const random = chance(77); let ways = 0;
  for (let n = 0; n < 300; n++) {
    const outline = n % 2 ? [[0, 0], [12, 0], [12, 7], [7, 7], [7, 12], [0, 12]] : [[0, 0], [10, 0], [10, 10], [0, 10]], items = [];
    for (let k = 0, m = 4 + Math.floor(random() * 10); k < m; k++) { const x = random() * 11, y = random() * 11, a = random() * 6.283, w = 0.05 + random() * 1.4, d = 0.05 + random() * 1.1, c = Math.cos(a), s = Math.sin(a), corners = random() < 0.25 ? [[-w, -d], [w, -d], [0, d]] : [[-w, -d], [w, -d], [w, d], [-w, d]]; items.push({ id: `m${k}`, project: `p${k}`, kind: 'game', solid: true, height: 2, footprint: corners.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]), play: { stand: [x - (d + 0.6) * -s, y - (d + 0.6) * c], look: [x, y, 1] } }); }
    const made = readHall({ floor: { outline }, entrance: { spot: [0, 0], direction: [0, 1] }, items }); let start = null; for (let k = 0; k < 400 && !start; k++) { const at = [random() * 12, random() * 12]; if (W.isFree(made, ...at)) start = at; } if (!start) continue; made.start = { x: start[0], y: start[1], yaw: 0 };
    for (let k = 0; k < 6; k++) { const state = W.create({ hall: made }), player = wanderer(random); for (let i = 0; i < 700; i++) { W.step(state, player(state), made); if (!(W.room(made, state.x, state.y) >= BODY - 1e-6)) assert.fail(`hall ${n}: ${W.room(made, state.x, state.y)}`); } }
    if (n % 3) continue; const spots = reachable(made, made.start); for (let k = 0; k < 25; k++) { const [x, y] = spots[Math.floor(random() * spots.length)], way = W.findPath(made, made.start.x, made.start.y, x, y); assert.ok(way, `hall ${n}: no way to ${x}, ${y}`); assert.ok(walkable(made, way)); ways++; }
    for (const place of made.places) { const state = W.create({ hall: made }); if (!W.go(state, made, place.id)) continue; while (state.trip) W.step(state, NONE, made); assert.deepEqual([state.x, state.y], [place.stand.x, place.stand.y]); }
  }
  assert.ok(ways > 2000, `${ways}`);
});
test('rules only: no page, no clock, no chance, no three.js', () => {
  for (const name of ['walk-core.js', 'walk-hall.js']) { const text = readFileSync(new URL(`../../play/20270204/walk/${name}`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''); assert.doesNotMatch(text, /\bTHREE\b|document|window|Date\b|performance|Math\.random|requestAnimation/); }
});
