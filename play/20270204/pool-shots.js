// Pool Sniper: the six set shots, how they are judged, which balls can be potted from here, and the one line the visitor sees while aiming.
// No THREE, no DOM, no clock, no Math.random. The table's frame and the physics: pool-physics.js. Everything here is chosen for play.
import { ball, BALL, copy, CUSHIONS, inPlay, playOut, POCKETS, POOL, REST, still, TABLE } from './pool-physics.js';

const R = BALL.radius, D = 2 * R, { halfLength: HX, halfWidth: HY } = TABLE;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// How much further off a person's eye is with nothing but the cue ball's line to go by: nearly nothing for a straight shot, more than twice for a ball cut by 45 degrees [assumed: nobody was measured].
// For the hands that stand in for visitors in the tests and the balance (pool-bot.js, snooker-bot.js).
export const byEye = (cut) => 1.2 + 1.65 * Math.abs(Math.sin(cut));
export const turnTo = (a) => Math.atan2(Math.sin(a), Math.cos(a)); // the same angle between -pi and pi

// Where to send a ball so that it drops: a little behind the middle of the mouth.
export const AIMS = Object.freeze(POCKETS.map((p) => Object.freeze([p.mouth[0] + p.ox * (p.kind === 'corner' ? 0.02 : 0.01), p.mouth[1] + p.oy * (p.kind === 'corner' ? 0.02 : 0.01)])));

// ---- the six set shots ----
// A straight shot: the pocket, the way the balls run (an angle), how far the object ball lies from the pocket and the cue ball from the object ball.
const straight = (pocket, run, near, gap) => {
  const [px, py] = AIMS[pocket], c = Math.cos(run), s = Math.sin(run), one = [px - c * near, py - s * near];
  return { cue: [one[0] - c * gap, one[1] - s * gap], one, aim: run, along: (d) => [one[0] + c * (d - D), one[1] + s * (d - D)] }; // along(d): d past where the cue ball stands when they touch
};
const RIGHT_TOP = 2, RIGHT_LOW = 3, deg = Math.PI / 180;
const first = straight(RIGHT_TOP, 34 * deg, 0.36, 0.36), stop = straight(RIGHT_LOW, -31 * deg, 0.60, 0.48), follow = straight(RIGHT_TOP, 27 * deg, 0.95, 0.46), draw = straight(RIGHT_LOW, -27 * deg, 0.50, 0.50);
const ring = ([x, y], r) => Object.freeze({ x, y, r });
// aim, tip and power are what the launcher is set to when the shot is laid out. `fixed`: the aim stays as it is, so that only the tip and the power count.
// `pot`: all the object balls have to go in. `ring`: the cue ball has to stop in it. `touch`: the cue ball has to come off one cushion and then meet the ball.
// `easy`: it counts even if the cue ball follows into the pocket.
const shot = (key, name, line, hint, set) => Object.freeze({ key, name, line, hint, tip: Object.freeze([0, 0]), power: 0.45, pot: true, ring: null, touch: false, easy: false, fixed: false, ...set, cue: Object.freeze(set.cue), balls: Object.freeze(set.balls.map(Object.freeze)) });
export const LESSONS = Object.freeze([
  shot('first', 'First shot', 'Point the line through the ball at the corner pocket.', 'Line it up and shoot.', { cue: first.cue, balls: [[1, ...first.one]], aim: first.aim + 0.5 * deg, easy: true }),
  shot('stop', 'Stop', 'Aim and power are right. Hit a little low to stop in the ring.', 'Hit it a little below the middle.', { cue: stop.cue, balls: [[2, ...stop.one]], aim: stop.aim, ring: ring(stop.along(0), 0.1), run: stop.aim }),
  shot('follow', 'Follow', 'Aim and power are right. Hit high to roll on into the ring.', 'Hit it above the middle.', { cue: follow.cue, balls: [[3, ...follow.one]], aim: follow.aim, power: 0.42, ring: ring(follow.along(0.66), 0.17), run: follow.aim }),
  shot('draw', 'Draw', 'Aim and power are right. Hit low to come back into the ring.', 'Hit it low.', { cue: draw.cue, balls: [[4, ...draw.one]], aim: draw.aim, power: 0.57, ring: ring(draw.along(-0.35), 0.24), run: draw.aim }),
  shot('side', 'Side', 'Come off the cushion and hit the ball. Side turns the rebound.', 'Hit it on the right.', { cue: [0.3, 0.12], balls: [[5, 0.72, -0.04]], aim: 0, pot: false, touch: true, fixed: true }),
  shot('both', 'Two in one', 'Aim and power are right. Hit well to the right to pot both.', 'Hit it well to the right.', { cue: [1.0306, 0.2346], balls: [[6, 1.1526, 0.5542], [7, 1.21, -0.575]], aim: 1.3265, power: 0.72 }),
]);
export const lay = (lesson) => { const l = LESSONS[lesson]; return [ball(0, ...l.cue), ...l.balls.map((b) => ball(...b))]; };

// ---- what happened during a shot, gathered from the physics' own events ----
// hit: the ball the cue ball touched first; rails: its cushions before that; after: cushions any ball reached after it; railed: the object balls that reached one;
// crossed: the cue ball was over the head string before its first touch.
export const facts = () => ({ slipped: false, hit: -1, rails: 0, after: 0, railed: [], crossed: false, potted: [], off: [], scratch: false });
export function gather(f, log, from = 0) {
  for (let i = from; i < log.length; i++) {
    const e = log[i];
    if (e.type === 'cushion') { if (f.hit >= 0) f.after++; else if (e.ball === 0) f.rails++; if (e.ball && !f.railed.includes(e.ball)) f.railed.push(e.ball); }
    else if (e.type === 'ball' && f.hit < 0 && (e.a === 0 || e.b === 0)) { f.hit = e.a === 0 ? e.b : e.a; if (e.x > TABLE.headString) f.crossed = true; }
    else if (e.type === 'pot' || e.type === 'off') { if (e.ball === 0) f.scratch = true; else (e.type === 'pot' ? f.potted : f.off).push(e.ball); }
  }
  return f;
}
// What came of a set shot. `balls` as they lie, `f` the facts. code: 'made' or why not; text: what to say, a few words.
export function judge(lesson, balls, f) {
  const l = LESSONS[lesson], cue = balls[0], no = (code, text) => ({ made: false, code, text }), yes = (text) => ({ made: true, code: 'made', text });
  if (f.slipped) return no('slipped', 'The tip slipped off');
  const left = l.balls.length - f.potted.length;
  if (l.easy && left === 0) return yes('In');
  if (l.touch) return f.hit >= 0 && f.rails === 1 ? yes('That is side spin') : no(f.scratch ? 'scratch' : 'wide', f.hit >= 0 ? 'Off the cushion first' : 'Missed. Tip further right');
  if (l.pot && left > 0) return no('missed', left < l.balls.length ? 'One in. Add side spin' : 'Missed the pocket');
  if (f.scratch) return no('scratch', 'Cue ball went in');
  if (l.ring) {
    const x = cue.x - l.ring.x, y = cue.y - l.ring.y; if (Math.hypot(x, y) > l.ring.r) {
      const past = x * Math.cos(l.run) + y * Math.sin(l.run) > 0;
      if (l.key === 'stop') return past ? no('long', 'Rolled on. Tip lower') : no('back', 'Came back. Tip higher');
      if (l.key === 'follow') return past ? no('long', 'Too far. Less power') : no('short', 'Short. Tip higher');
      return past ? no('short', 'Short. Tip lower') : no('long', 'Too far. Less power');
    }
  }
  return yes(l.key === 'both' ? 'Both' : 'Yes');
}

// ---- what does not depend on the game, for any table ----
// physics: what makePhysics of pool-physics.js gives. The functions exported from here are the pool table's.
export function makeShots({ BALL, CUE, TABLE, strike, advance }) {
  const R = BALL.radius, D = 2 * R, { halfLength: HX, halfWidth: HY } = TABLE;

  // Is the way from a to b free of balls (a ball's width of room), but for those whose ids are named?
  function free(balls, ax, ay, bx, by, but, room = D * 0.995) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-9, ux = dx / l, uy = dy / l;
    for (const b of balls) { if (!inPlay(b) || but.includes(b.id)) continue; const x = b.x - ax, y = b.y - ay, u = clamp(x * ux + y * uy, 0, l); if (Math.hypot(x - u * ux, y - u * uy) < room) return false; }
    return true;
  }

  // ---- a free place for a ball ----
  const clash = (balls, x, y, but, room = D + 0.0005) => balls.find((b) => inPlay(b) && b.id !== but && Math.hypot(b.x - x, b.y - y) < room) || null;
  const within = (x, y, most = HX - R - 0.002) => [clamp(x, -(HX - R - 0.002), most), clamp(y, -(HY - R - 0.002), HY - R - 0.002)];
  function place(balls, id, x, y, most) { // the nearest free place found by going round in growing rings, or null
    for (let r = 0; r < 0.4; r += 0.006) for (let k = 0, n = r === 0 ? 1 : 24; k < n; k++) { const [u, v] = within(x + r * Math.cos(2 * Math.PI * k / n), y + r * Math.sin(2 * Math.PI * k / n), most); if (!clash(balls, u, v, id)) return [u, v]; }
    return null;
  }

  // ---- the one line shown while aiming ----
  // Straight, the way the cue ball leaves the tip (side sends it off a little to the other side of the cue), to the first ball or the cushion. It says where one shoots and nothing of what comes of it:
  // not where the balls touch, where either goes then, whether it is far enough, whether it is the right ball. { from, to, aim, ball: the first ball's id or null, cover }
  // The line ends on that ball, or beside it where only the cue ball's edge would touch it.
  // cover: how the cue ball will stand before that ball when they touch, seen along the line: id, off, how far the ball's middle lies to the right of the line, in balls' widths (0 full, 0.5 half, 1 not at all;
  // more: where the line meets no ball, the nearest one it only just passes);
  // before: the nearer balls that hide part of it from there, [id, off], the furthest first.
  function sight(balls, shot) {
    const cue = balls.find((b) => b.id === 0 && inPlay(b)); if (!cue) return null; const own = { ...cue }, out = Math.hypot(shot.tip[0], shot.tip[1]), held = out > CUE.miscue ? CUE.miscue / out : 1; // (a tip set too far out slips off: the line does not tell that)
    strike(own, shot.aim, shot.tip[0] * held, shot.tip[1] * held, Math.max(0.1, shot.power)); const aim = Math.atan2(own.vy, own.vx), c = Math.cos(aim), s = Math.sin(aim);
    let wall = Math.min(c ? (Math.sign(c) * HX - cue.x) / c : Infinity, s ? (Math.sign(s) * HY - cue.y) / s : Infinity), far = wall, met = null, first = Infinity; const near = [];
    for (const b of balls) { if (!b.id || !inPlay(b)) continue; const x = b.x - cue.x, y = b.y - cue.y, along = x * c + y * s, off = x * s - y * c; if (along <= 0) continue; near.push([b.id, off / D, along]); if (Math.abs(off) >= D) continue; const end = along - Math.sqrt(Math.max(0, R * R - off * off)), touch = along - Math.sqrt(D * D - off * off); if (end < wall && touch < first) { first = touch; far = end; met = near.at(-1); } } // (the first one the cue ball touches, not the first one the line runs through)
    const shown = met || near.filter(([, off, along]) => along < wall && Math.abs(off) < 1.35).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))[0] || null;
    return { from: [cue.x, cue.y], to: [cue.x + c * far, cue.y + s * far], aim, ball: met && met[0], cover: shown && { id: shown[0], off: shown[1], before: near.filter(([id, off, along]) => id !== shown[0] && along < shown[2] && Math.abs(off - shown[1]) < 1).sort((a, b) => b[2] - a[2]).map(([id, off]) => [id, off]) } };
  }

  // ---- what a shot does, for the players that are worked out (never drawn) ----
  // The shot is really played, on a copy, until enough is known: `path` of the cue ball to the first ball (or as far as `before` metres), `ghost` where it is when
  // they touch, `object` the hit ball's id, way and first stretch, `after` the cue ball's way from there, spin and all. `cushion`: where the cue ball meets a cushion first.
  // past: with a cushion on the cue ball's way after the touch, the line ends this far behind it. `falls`: the cue ball goes down a pocket on the way that is shown.
  function preview(balls, shot, { before = 3, after = 0.45, object = 0.45, past = Infinity } = {}) {
    const own = copy(balls).filter(inPlay), cue = own.find((b) => b.id === 0), out = { path: [], ghost: null, object: null, after: [], cushion: null, falls: false }; if (!cue) return out;
    for (const b of own) { b.mode = REST; b.vx = b.vy = b.vz = b.wx = b.wy = b.wz = 0; } // (a ball still turning on its spot counts as lying still)
    const log = [], add = (list, b) => { const l = list.at(-1); if (l && Math.hypot(b.x - l[0], b.y - l[1]) < 1e-5) return 0; list.push([b.x, b.y]); return l ? Math.hypot(b.x - l[0], b.y - l[1]) : 0; };
    let gone = 0, since = 0, sent = 0, hit = null, line = null; add(out.path, cue); strike(cue, shot.aim, shot.tip[0], shot.tip[1], shot.power);
    for (let k = 0; k < 1500; k++) {
      // Up to the first touch in long strides, then in short ones for a smooth line. A stride that brings the touch is taken again up to that very moment.
      const slice = hit ? 1 / 120 : 1 / 60, from = hit ? null : copy(own), fromLog = log.length; advance(own, slice, log, false);
      if (!hit) {
        const touch = log.slice(fromLog).find((e) => e.type === 'ball' && (e.a === 0 || e.b === 0)), wall = log.slice(fromLog).find((e) => e.type === 'cushion' && e.ball === 0 && (!touch || e.at <= touch.at));
        if (wall || touch) { // (go back and stop on the spot, for a sharp corner in the line)
          const at = (wall && !(touch && touch.at < wall.at) ? wall : touch).at; for (let i = 0; i < own.length; i++) Object.assign(own[i], from[i]); log.length = fromLog;
          advance(own, Math.max(1e-7, at + 1e-9), log, false); gone += add(out.path, cue); if (wall && !out.cushion) out.cushion = [cue.x, cue.y];
          const now = log.slice(fromLog).find((e) => e.type === 'ball' && (e.a === 0 || e.b === 0));
          if (now) { const id = now.a === 0 ? now.b : now.a, was = from.find((b) => b.id === id); hit = own.find((b) => b.id === id); out.ghost = was.mode === REST ? [2 * now.x - was.x, 2 * now.y - was.y] : [cue.x, cue.y]; const v = Math.hypot(hit.vx, hit.vy) || 1; line = [[was.x, was.y]]; out.object = { ball: hit.id, x: was.x, y: was.y, dx: hit.vx / v, dy: hit.vy / v, path: line }; out.after.push([...out.ghost]); }
        } else gone += add(out.path, cue);
        if (!hit && (gone > before || !inPlay(cue) || still(own))) break; continue;
      }
      if (since < after && inPlay(cue)) { since += add(out.after, cue); if (past < Infinity && log.slice(fromLog).some((e) => e.type === 'cushion' && e.ball === 0)) { after = Math.min(after, since + past); past = Infinity; } } if (sent < object && inPlay(hit)) sent += add(line, hit);
      if ((since >= after || !inPlay(cue) || !(cue.mode > 1)) && (sent >= object || !inPlay(hit) || !(hit.mode > 1))) break;
    }
    out.falls = !inPlay(cue); return out;
  }
  return { free, clash, within, place, sight, preview };
}
export const { free, clash, within, place, sight, preview } = makeShots(POOL);

// ---- what can be potted from here ----
// Every ball and pocket with a free way, the likeliest first. aim: the plain geometric one (no throw, no squirt). window: how far off the aim may be, in radians.
export function chances(balls, cue = balls[0]) {
  const list = [];
  for (const b of balls) {
    if (b.id === 0 || !inPlay(b)) continue;
    for (let k = 0; k < POCKETS.length; k++) {
      const [px, py] = AIMS[k], x = px - b.x, y = py - b.y, near = Math.hypot(x, y), ux = x / near, uy = y / near, p = POCKETS[k], square = ux * p.ox + uy * p.oy; if (square < (p.kind === 'side' ? 0.62 : 0.72)) continue;
      const gx = b.x - ux * D, gy = b.y - uy * D, cx = gx - cue.x, cy = gy - cue.y, far = Math.hypot(cx, cy); if (far < 1e-6 || Math.abs(gx) > HX - R || Math.abs(gy) > HY - R) continue;
      const cut = (cx * ux + cy * uy) / far; if (cut < 0.26) continue; // no thinner than 75 degrees
      if (!free(balls, b.x, b.y, px, py, [0, b.id]) || !free(balls, cue.x, cue.y, gx, gy, [0, b.id])) continue;
      const half = (p.kind === 'side' ? TABLE.side.mouth : TABLE.corner.mouth) / 2 * square - R * 0.8, window = half / near * D * cut / far; // the pocket's half opening, seen back through the hit
      list.push({ ball: b.id, pocket: k, aim: Math.atan2(cy, cx), cut: Math.acos(clamp(cut, -1, 1)), near, far, window });
    }
  }
  return list.sort((a, b) => b.window - a.window || a.ball - b.ball || a.pocket - b.pocket);
}

export { CUSHIONS, playOut };
