// What FULL THROTTLE's cars run into: the barrier, and each other. A push at the place where they touch, square to it, and friction along it; both turn a car as well as they move it
// (TEXTBOOK: impulses). What one car loses the other gets, and no push ever gives back more speed than there was. So a nudge at a rear corner does turn a car round.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: nothing in here is a result of the project. tools/studio-play-20270119/drive.md
import { clamp } from './race-core.js';
import { CAR } from './drive-car.js';
import { headingAt, locate, placeAt, read, wallAt } from './drive-track.js';

// The outline is a rectangle with round corners: ROUND m of roundness about a smaller rectangle.
const ROUND = 0.30, MIDDLE = CAR.nose - CAR.long / 2, HALF_LONG = CAR.long / 2 - ROUND, HALF_WIDE = CAR.wide / 2 - ROUND, REACH = Math.hypot(CAR.nose, CAR.wide / 2);
export const TOUCH = Object.freeze({ carBack: 0.15, carRub: 0.35, wallBack: 0.12, wallRub: 0.50 }); // how much of the speed comes back, and friction: light bodywork that gives way; at the barrier the wheels touch first, and leaning on it must never be quicker than braking (PLAY within the TEXTBOOK's 0.1 to 0.3, 0.3 to 0.6)
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [MIDDLE + a * HALF_LONG, b * HALF_WIDE]);

const world = (car) => { const c = Math.cos(car.heading), n = Math.sin(car.heading); return { car, c, n, vx: car.speed * c - car.side * n, vy: car.speed * n + car.side * c, r: car.turn }; };
const back = ({ car, c, n, vx, vy, r }) => { car.speed = vx * c + vy * n; car.side = vy * c - vx * n; car.turn = r; };
const speedAt = (b, px, py) => [b.vx - b.r * py, b.vy + b.r * px]; // of the point p, m from its middle of mass
const push = (b, px, py, jx, jy) => { b.vx += jx / CAR.mass; b.vy += jy / CAR.mass; b.r += (px * jy - py * jx) / CAR.yaw; };
// How easily the point p of a car gives way: along n, across it, and how much of the one a push along the other brings with it (it turns the car).
const give = { nn: 0, tt: 0, nt: 0 };
const easy = (px, py, nx, ny) => { const n = px * ny - py * nx, t = px * nx + py * ny; give.nn += 1 / CAR.mass + n * n / CAR.yaw; give.tt += 1 / CAR.mass + t * t / CAR.yaw; give.nt += n * t / CAR.yaw; };
// The two pushes of one knock, worked out together, since each changes the speed along the other (TEXTBOOK: plane impact with friction): jn square to the face, so that `back` of the closing speed comes back,
// jt along it, so that the rubbing stops, or as much as friction can. vn < 0: closing, vt: rubbing. If together they would give the cars more than they had, nothing springs back.
const J = { n: 0, t: 0 };
function knock(vn, vt, back, rub) {
  const { nn, tt, nt } = give, gains = () => (2 * vn + nn * J.n + nt * J.t) * J.n + (2 * vt + nt * J.n + tt * J.t) * J.t;
  for (const e of back ? [back, 0] : [0]) {
    const want = -(1 + e) * vn, k = nn * tt - nt * nt; J.n = (want * tt + vt * nt) / k; J.t = (-vt * nn - want * nt) / k;
    if (J.n <= 0 || Math.abs(J.t) > rub * J.n) { const s = Math.sign(J.t) || 1; J.n = want / Math.max(0.2 * nn, nn + s * rub * nt); J.t = s * rub * J.n; } if (gains() <= 0) return J;
  }
  J.n = -vn / nn; J.t = 0; return J;
}

// The barrier. Four round corners against its face; it stands still and gives nothing. Returns the hardest closing speed, m/s; car.knock and car.wall say the same.
export function fence(car, way) {
  car.knock = 0; car.wall = 0; const side = car.across >= 0 ? 1 : -1; if (Math.abs(car.across) + REACH < wallAt(way, car.s, side) - 0.2) return 0; let b = null, hardest = 0, touching = 0, much = 0, mx = 0, my = 0;
  for (const [x, y] of CORNERS) {
    const c = Math.cos(car.heading), n = Math.sin(car.heading), px = x * c - y * n, py = x * n + y * c, at = locate(way, car.x + px, car.y + py, car.s + x), sign = at.across >= 0 ? 1 : -1, into = Math.abs(at.across) + ROUND - wallAt(way, at.s, sign); if (into <= 0) continue;
    // (n: away from the barrier, square to its own face: where it closes in or opens, that is not square to the road, up to 17 degrees)
    const h = headingAt(way, at.s), opens = (wallAt(way, at.s + 1, sign) - wallAt(way, at.s - 1, sign)) / 2 / Math.max(0.25, 1 - at.across * read(way, way.bend, at.s)), long = Math.sqrt(1 + opens * opens), nx = (Math.sin(h) * sign + Math.cos(h) * opens) / long, ny = (-Math.cos(h) * sign + Math.sin(h) * opens) / long, deep = into / long, qx = px - nx * ROUND, qy = py - ny * ROUND; touching = sign; if (deep > much) { much = deep; mx = nx * deep; my = ny * deep; }
    b ??= world(car); const [ux, uy] = speedAt(b, qx, qy), closing = -(ux * nx + uy * ny); if (closing <= 0) continue; hardest = Math.max(hardest, closing);
    give.nn = give.tt = give.nt = 0; easy(qx, qy, nx, ny); const { n: jn, t: jt } = knock(-closing, uy * nx - ux * ny, closing > 1 ? TOUCH.wallBack : 0, TOUCH.wallRub); push(b, qx, qy, nx * jn - ny * jt, ny * jn + nx * jt);
  }
  if (b) back(b); if (much > 0) { car.x += mx; car.y += my; const at = locate(way, car.x, car.y, car.s); car.s = at.s; car.across = at.across; }
  if (Math.abs(car.across) > wallAt(way, car.s, side) - 0.2) { const p = placeAt(way, car.s, side * (wallAt(way, car.s, side) - 0.2)); car.x = p.x; car.y = p.y; car.across = side * (wallAt(way, car.s, side) - 0.2); } // (never behind it)
  car.knock = hardest; car.wall = hardest ? touching : 0; return hardest;
}

// Two cars. Returns m/s with which they came together at the place where they touch (0.001 when they only lean on each other), or 0. The pushes on both are equal and opposite.
const spot = { gap: 0, nx: 0, ny: 0, x: 0, y: 0 }, near = [];
// How a corner of one lies to the other's rectangle; n points from `box` to the corner.
function corners(from, box, sign) {
  const c = Math.cos(from.heading), n = Math.sin(from.heading), bc = Math.cos(box.heading), bn = Math.sin(box.heading);
  for (const [x, y] of CORNERS) {
    const px = from.x + x * c - y * n, py = from.y + x * n + y * c, dx = px - box.x, dy = py - box.y, u = dx * bc + dy * bn - MIDDLE, v = dy * bc - dx * bn, qu = clamp(u, -HALF_LONG, HALF_LONG), qv = clamp(v, -HALF_WIDE, HALF_WIDE); let eu = u - qu, ev = v - qv, gap = Math.sqrt(eu * eu + ev * ev);
    if (gap < 1e-9) { const du = HALF_LONG - Math.abs(u), dv = HALF_WIDE - Math.abs(v); if (du < dv) { eu = Math.sign(u) || 1; ev = 0; gap = -du; } else { eu = 0; ev = Math.sign(v) || 1; gap = -dv; } } else { eu /= gap; ev /= gap; }
    if (gap < 2 * ROUND) { const nx = eu * bc - ev * bn, ny = eu * bn + ev * bc; near.push({ gap, nx: nx * sign, ny: ny * sign, x: px - nx * (ROUND + (gap - 2 * ROUND) / 2), y: py - ny * (ROUND + (gap - 2 * ROUND) / 2) }); }
  }
}
export function touch(a, b) {
  if (a.ghost > 0 || b.ghost > 0) return 0; const dx = b.x - a.x, dy = b.y - a.y; if (dx * dx + dy * dy > 4 * REACH * REACH) return 0;
  near.length = 0; corners(b, a, 1); corners(a, b, -1); if (!near.length) return 0; // n: from a to b
  // the deepest one leads; others that lie as deep and point the same way share the place with it (two flanks side by side touch along a line)
  let first = near[0]; for (const one of near) if (one.gap < first.gap) first = one; let m = 0; spot.x = spot.y = 0; for (const one of near) if (one.gap < first.gap + 0.03 && one.nx * first.nx + one.ny * first.ny > 0.96) { spot.x += one.x; spot.y += one.y; m++; } spot.x /= m; spot.y /= m; const { nx, ny, gap } = first;
  const A = world(a), B = world(b), ax = spot.x - a.x, ay = spot.y - a.y, bx = spot.x - b.x, by = spot.y - b.y, apart = Math.min(0.25, 2 * ROUND - gap) / 2; a.x -= nx * apart; a.y -= ny * apart; b.x += nx * apart; b.y += ny * apart;
  const [ux, uy] = speedAt(A, ax, ay), [wx, wy] = speedAt(B, bx, by), into = (ux - wx) * nx + (uy - wy) * ny; if (into <= 0) return 0.001;
  give.nn = give.tt = give.nt = 0; easy(ax, ay, nx, ny); easy(bx, by, nx, ny); const { n: jn, t: jt } = knock(-into, (wy - uy) * nx - (wx - ux) * ny, into > 1 ? TOUCH.carBack : 0, TOUCH.carRub), jx = nx * jn - ny * jt, jy = ny * jn + nx * jt; push(A, ax, ay, -jx, -jy); push(B, bx, by, jx, jy); back(A); back(B); return into;
}
