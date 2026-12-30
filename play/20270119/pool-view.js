// Pool Sniper: the camera. A view is a way to look (turn, lean) and the places that have to be in the picture; where the camera stands follows exactly from both, so
// what counts is always inside the part of the picture that no control covers, on every screen. On its way from one view to the next the camera keeps looking at the
// table: what travels is the point in the middle of the free picture, the distance to it and the two angles, softly at both ends, and it never swings round fast. Jumps are cuts.
import * as THREE from 'three';

const RAD = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), aim = new THREE.Vector3();
const axes = (turn, lean) => { const c = Math.cos(lean); way.set(-Math.cos(turn) * c, Math.sin(lean), Math.sin(turn) * c); right.crossVectors(UP, way).normalize(); up.crossVectors(way, right); }; // way: from what is seen back to the camera
const near = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// What a view is made of: the point in the middle of the free picture, the logarithm of the distance, turn, lean, and where on the screen the middle of the free picture is.
const SWING = 2; // radians a second, at most
const X = 0, Y = 1, Z = 2, FAR = 3, TURN = 4, LEAN = 5, U = 6, V = 7, FOV = 8; // (and how wide the lens is, in degrees)

// turn: the way one looks over the table (radians, as the core's angles), lean: how far down (radians). points: [x, y, height] on the table. rect: the free part, pixels.
export function stand({ turn, lean, points, least = 0.5, most = 9 }, { fov, width, height, rect }) {
  axes(turn, lean); const t = Math.tan(fov * RAD / 2), a = t * width / height, xl = (rect.x / width * 2 - 1) * a, xr = ((rect.x + rect.width) / width * 2 - 1) * a, yt = (1 - rect.y / height * 2) * t, yb = (1 - (rect.y + rect.height) / height * 2) * t;
  let A = -Infinity, B = Infinity, C = -Infinity, D = Infinity, close = -Infinity, mean = 0; for (const [x, y, h = 0] of points) { const p = x * right.x + h * right.y - y * right.z, q = x * up.x + h * up.y - y * up.z, r = x * way.x + h * way.y - y * way.z; A = Math.max(A, p + xr * r); B = Math.min(B, p + xl * r); C = Math.max(C, q + yt * r); D = Math.min(D, q + yb * r); close = Math.max(close, r); mean += r / points.length; }
  const z = Math.min(close + most, Math.max(close + least, (A - B) / (xr - xl), (C - D) / (yt - yb))), x = ((A - xr * z) + (B - xl * z)) / 2, y = ((C - yt * z) + (D - yb * z)) / 2, u = (xl + xr) / 2, v = (yt + yb) / 2, far = z - mean;
  const p = new THREE.Vector3().addScaledVector(right, x + u * far).addScaledVector(up, y + v * far).addScaledVector(way, mean); return [p.x, p.y, p.z, Math.log(far), turn, lean, u, v, fov];
}
// a view given as a place, what is in the middle of the picture, and the lens
export function pose({ from, to, fov }) { const dx = from[0] - to[0], dy = from[1] - to[1], dz = from[2] - to[2], far = Math.hypot(dx, dy, dz); return [...to, Math.log(far), Math.atan2(dz, -dx), Math.asin(dy / far), 0, 0, fov]; }
// where a place on the table (x, y, height) stands in the picture of a view, in pixels
export function place(view, [x, y, h = 0], { width, height }) { axes(view[TURN], view[LEAN]); const far = Math.exp(view[FAR]), d = aim.set(x - view[X], h - view[Y], -y - view[Z]).addScaledVector(way, -far).addScaledVector(right, view[U] * far).addScaledVector(up, view[V] * far), t = Math.tan(view[FOV] * RAD / 2), deep = -d.dot(way); return [(1 + d.dot(right) / (deep * t * width / height)) / 2 * width, (1 - d.dot(up) / (deep * t)) / 2 * height]; }
export const turnOf = (view) => view[TURN];
export function makeView({ camera }) {
  let now = null, wanted = null, pace = 4, begun = 1, fresh = false, moved = false, riding = false; const speed = new Float64Array(9);
  const put = () => { if (Math.abs(camera.fov - now[FOV]) > 1e-4) { camera.fov = now[FOV]; camera.updateProjectionMatrix(); } axes(now[TURN], now[LEAN]); const far = Math.exp(now[FAR]); camera.position.set(now[X], now[Y], now[Z]).addScaledVector(way, far).addScaledVector(right, -now[U] * far).addScaledVector(up, -now[V] * far); camera.up.copy(up); aim.copy(camera.position).sub(way); camera.lookAt(aim); camera.updateMatrixWorld(); };
  return {
    get now() { return now; }, get wanted() { return wanted; }, get moved() { return moved; }, // moved: it travelled here (false on the very frame of a cut)
    set(view, { cut = false, speed: quick = 4 } = {}) {
      const was = wanted; wanted = view; riding = false; pace = quick * 1.75; if (now) pace = Math.min(pace, 1.5 * SWING * Math.E / Math.max(0.01, Math.abs(near(now[TURN] - view[TURN])))); // (a long way round takes its time)
      if (was && (Math.abs(near(was[TURN] - view[TURN])) > 0.15 || Math.abs(was[FAR] - view[FAR]) > 0.15 || Math.hypot(was[X] - view[X], was[Y] - view[Y], was[Z] - view[Z]) > 0.25)) begun = Math.min(begun, 0.12); // somewhere else: it gets going softly
      if (cut || !now) { now = view.slice(); speed.fill(0); fresh = true; put(); } },
    // the same view, gone on with what it follows: the change counts at once, and only what is still left of the way here goes on, softly but soon over
    ride(view) { if (!now || !wanted) { this.set(view, { cut: true }); return; } for (let i = 0; i < 9; i++) now[i] += i === TURN ? near(view[i] - wanted[i]) : view[i] - wanted[i]; wanted = view; riding = true; },
    update(dt) { // each number on a spring that never swings over
      moved = !fresh; fresh = false; if (!now || !wanted || !(dt > 0)) return; begun = Math.min(1, begun + dt / 0.35); const full = riding ? Math.min(13, 1.5 * SWING * Math.E / Math.max(0.01, Math.abs(near(now[TURN] - wanted[TURN])))) : pace, w = full * begun * begun * (3 - 2 * begun), e = Math.exp(-w * dt);
      for (let i = 0; i < 9; i++) { const off = i === TURN ? near(now[i] - wanted[i]) : now[i] - wanted[i], c = speed[i] + w * off; speed[i] = (speed[i] - w * c * dt) * e; now[i] = wanted[i] + (off + c * dt) * e; if (i === TURN && Math.abs(speed[i]) > SWING) { speed[i] = Math.sign(speed[i]) * SWING; now[i] = wanted[i] + off + speed[i] * dt; } }
      put();
    },
  };
}

/* ---------- down on the shot: how one stands while one aims, the same for every game ---------- */
// The eye of a player. It stands in the upright plane through the cue ball and the line of the shot, so launcher, cue ball and line are the middle line of the picture on every screen; whoever turns the
// aim walks round the cue ball. It never moves in on a ball: near and far lie as they lie. high and back: metres over the cloth and behind the cue ball, down on the shot and standing up
// (a person's eye 1.65 m over the floor, the cloth at about 0.83). A player at a table is lower and nearer still, 0.2 and 0.75, with a cue beside the chin instead of the launcher before him.
export const EYE = Object.freeze({ down: Object.freeze({ high: 0.36, back: 1 }), up: Object.freeze({ high: 0.82, back: 1.45 }) });
// One lens for all of it. The picture's diagonal sees the same on every screen (69 degrees), within bounds: 40 degrees high on a computer, 63 on an upright phone.
export const lensOf = (width, height) => 2 * Math.atan(Math.min(0.62, Math.max(0.34, 0.687 / Math.hypot(1, width / height)))) / RAD;
const HOUSE = Object.freeze({ front: 0.13, rear: 0.507, top: 0.092 }), CLEAR = 0.3, MOST = 0.62; // metres: the launcher's body behind the cue's tip and over its axis; how far before the ball the line has to come out from behind it; no higher than this for its sake: what it then still hides is seen through it (GLASS in pool-launcher.js)
// x, y: the cue ball; aim: the line's angle; lean: how far the launcher stands up (radians); up: 0 down on the shot, 1 standing. horizon: where the horizon lies in the picture, top: from where on down a ball may lie (pixels)
export function down({ x, y, aim, lean = 0, up = 0, R, HX, HY }, { width, height, horizon, top }) {
  const c = Math.cos(aim), s = Math.sin(aim), fov = lensOf(width, height), f = height / 2 / Math.tan(fov * RAD / 2), h = EYE.down.high + (EYE.up.high - EYE.down.high) * up, b = EYE.down.back + (EYE.up.back - EYE.down.back) * up;
  // over a cushion or a ball the launcher stands up behind: the eye goes up just so far that the line is seen over it from CLEAR before the ball on, and back half as much
  let steep = 0; for (const u of [HOUSE.front, HOUSE.rear]) steep = Math.max(steep, (R + u * Math.sin(lean) + HOUSE.top * Math.cos(lean)) / (u * Math.cos(lean) - HOUSE.top * Math.sin(lean) + CLEAR));
  const high = Math.max(h, Math.min(MOST, steep * (b + CLEAR - 0.5 * h) / (1 - 0.5 * steep))), back = b + 0.5 * (high - h), far = Math.min(c ? (Math.sign(c) * HX - x) / c : Infinity, s ? (Math.sign(s) * HY - y) / s : Infinity);
  // how far it looks down: the horizon in its place; from higher up the cue ball in its place, as long as the far end of the line stays in the picture
  const usual = Math.atan((height / 2 - horizon) / f), ball = (h, b) => Math.atan((h - R) / b), pitch = Math.min(usual + ball(high, back) - ball(EYE.down.high, EYE.down.back), Math.atan(high / (back + far)) + Math.atan((height / 2 - top) / f));
  axes(aim, pitch); const D = 1.6; return [x - c * back - way.x * D, high - way.y * D, -(y - s * back) - way.z * D, Math.log(D), aim, pitch, 0, 0, fov];
}
// ctx: the play's; frame(): { horizon, top }; on: the table's R, HX, HY; one: { x, y, aim (the line's), angle (the launcher's), balls }
export function makeStance({ ctx, view, launcher, frame, on }) {
  let up = 0, high = 0, glassy = 0; const { camera } = ctx.stage, spot = new THREE.Vector3(), size = new THREE.Vector2(), lens = () => ctx.height / 2 / Math.tan(camera.fov * RAD / 2), lean = (one) => launcher.lean(one.x, one.y, one.angle, one.balls);
  const see = (one) => down({ ...on, ...one, lean: high, up }, { width: ctx.width, height: ctx.height, ...frame() }), eyeTo = (x, y, z = on.R) => Math.hypot(camera.position.x - x, camera.position.y - z, camera.position.z + y);
  const soft = (dt) => (ctx.reducedMotion ? 1 : 1 - Math.exp(-7 * dt));
  const at = (x, y, z = on.R) => { spot.set(x, z, -y).project(camera); return spot.z < 1 ? [(spot.x + 1) / 2 * ctx.width, (1 - spot.y) / 2 * ctx.height] : null; };
  return {
    get up() { return up; },
    // how far one stands up: wanted 0 to 1; softly, or at once
    rise(wanted, dt) { up += (wanted - up) * soft(dt); if (Math.abs(wanted - up) < 1e-3) up = wanted; },
    at(one) { high = lean(one); return see(one); }, // the view as it will be
    follow(one, dt) { high += (lean(one) - high) * soft(dt); view.ride(see(one)); }, // once a picture while one aims: the turn at once, only the height softly
    // A hand that goes dx pixels to the side at the height y of the picture: by how much the aim turns (radians, to the left is more). Drawn from the line to a ball it brings the line to that ball;
    // far down, beside the cue ball, it turns no faster than half a metre before it. c: the cue ball
    turn(y, dx, c) { const f = lens(), pitch = -Math.asin(camera.getWorldDirection(spot).y), below = pitch + Math.atan((y - ctx.height / 2) / f), e = camera.position.y, reach = below > 0.01 ? Math.min(1e3, e / Math.tan(below)) : 1e3, back = Math.hypot(camera.position.x - c.x, camera.position.z + c.y); return -dx * (reach * Math.cos(pitch) + e * Math.sin(pitch)) / (f * Math.max(0.5, reach - back)); },
    // the ball under a finger or the mouse: as it is seen, and at least 20 pixels round its middle
    under(pointer, balls) { let best = null, least = Infinity; for (const b of balls) { const p = at(b.x, b.y); if (!p) continue; const d = Math.hypot(p[0] - pointer.x, p[1] - pointer.y); if (d < Math.max(20, 1.25 * lens() * on.R / eyeTo(b.x, b.y)) && d < least) { least = d; best = b; } } return best; },
    // the launcher turns to glass round the cue ball where it stands before it. much: 0 or 1
    glass(c, much, dt, renderer) { glassy = dt > 0 && !ctx.reducedMotion ? glassy + Math.min(dt / 0.3, Math.max(-dt / 0.2, much - glassy)) : much; if (!glassy) { launcher.glass(0, 0, 1, 0); return; } const p = at(c.x, c.y), k = renderer.getDrawingBufferSize(size).y / ctx.height; if (p) launcher.glass(p[0] * k, (ctx.height - p[1]) * k, k * lens() * on.R / eyeTo(c.x, c.y), glassy); },
  };
}
