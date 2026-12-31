// The rules of LAST CONE STANDING: a match of robots, two against two. The visitor arranges a program for 30 seconds, then drives for two minutes. No picture, no clock, no chance of its own.
// How it is meant and why: tools/studio-play-20270119/ftc.md. All sizes of the visitor's robot are its page's; speeds, forces and points are this game's.
import { CORNER, FOOT, HALF, LINES, LINES_OF, NEST, POLES, ROD, SOURCES, parked } from './ftc-field.js';
import { newMind, think, defaultProgram } from './ftc-minds.js';

export const STEP = 1 / 120, OWN = 30, HAND = 120, LAST = 30, READY = 2.1, SWITCH = 1.9, POLE = 3, LINE = 10, PARK = 10, LOCK = 10, CONES = 5, FAST = 4;
export { CORNER, FOOT, HALF, LINES, LINES_OF, NEST, POLES, ROD, SOURCES, parked };
// The robot, metres (its page's model): its middle lies between the wheels; claw and ring work in one plane, a little right of the middle.
export const BOT = Object.freeze({ front: 0.281, back: 0.235, half: 0.234, side: -0.030, reach: Object.freeze([0.597, 1.027]) });
const RING = 0.1003, RISE = 0.226, BASE = 0.471, UP = 0.3916; //            ring at the foot of its lift: so far behind the middle; its way back and up over the whole lift; how high a cone's edge is held
export const LIFT = Object.freeze([0.68, 0.68, 0.74, 1]); //                how far the lift goes for each height
export const behind = (lift) => RING + RISE * lift, edge = (lift) => BASE + UP * lift;
export const DRIVE = Object.freeze({ top: 1.4, side: 0.86, lifted: 0.8, gain: 4.2, brake: 6.5, turn: 5.2, swing: 34 }); // m/s, share sideways, m/s with the lift up, m/s2, rad/s, rad/s2
export const TIME = Object.freeze({ reach: 0.52, bring: 0.80, raise: 0.68, turn: 0.28, lower: 0.48, hand: 1.2, wish: 0.6, settle: 1.00, patient: 0.60 }); // s
export const FIT = Object.freeze({ clean: 0.030, catch: 0.052 }), KNOCK = 1.05; // m a cone may be off the pole; m/s of a bump that shakes a cone out of a raised lift
export const G_FALL = 9.81;
const G = G_FALL, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)), hyp = Math.hypot;
export const random = (state) => { let t = (state.dice = (state.dice + 0x6d2b79f5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const START = [[-0.80, -1.30, 0], [0.80, -1.30, 0], [0.80, 1.30, 1], [-0.80, 1.30, 1]];
export const LEVELS = Object.freeze([{ name: 'Match 1', skill: 0.02 }, { name: 'Match 2', skill: 0.24 }, { name: 'Final', skill: 0.51 }]), ALLY = 0.10;
// options: level 0 to 2; program: what the visitor's robot does by itself (without it the plan is asked for); solo: only the visitor's robot, to see what a program does; plan: false starts at once
export function create({ seed = 1, options = {} } = {}) {
  const { level = 0, program = null, solo = false, plan = true, rivals = LEVELS[level].skill, ally = ALLY } = options, state = {
    seed, dice: (seed * 2654435761) | 0, level, solo, time: 0, phase: 'plan', left: 0, events: [], score: 0, scores: [0, 0], cones: [0, 0], parks: [0, 0], lines: [[], []], held: [0, 0], program: program ?? defaultProgram(0),
    poles: POLES.map(() => ({ stack: [], owner: -1, locked: false })), sources: SOURCES.map((s) => ({ count: s.kind === 'stack' ? CONES : 0, wait: 0 })), loose: [], falls: [], tally: { placed: 0, missed: 0, clean: 0, knocked: 0, best: 0, own: 0 }, last: false,
    robots: START.map(([x, y, side], k) => ({ k, side, x, y, a: side ? -Math.PI / 2 : Math.PI / 2, vx: 0, vy: 0, w: 0, arm: 'loaded', t: 0, lift: 0, turn: 0, cone: { white: false }, pole: -1, source: null, grab: null, wish: 0, held: 0, settled: 0, pushed: false, hold: false, shook: 0, go: [0, 0], miss: 0, post: null, glide: 0, out: solo && k > 0, roll: 0, slip: 0, mark: 0, jam: 0, back: 0, stall: 0, square: 0, calm: 0, from: [0, 0] })),
  };
  state.minds = state.robots.map((r) => newMind(state, r.k, r.k === 0 ? 0.6 : r.k === 1 ? ally : rivals, r.k ? defaultProgram(r.k, level) : state.program));
  if (solo || !plan) begin(state, 'own', OWN); return state;
}
function begin(state, phase, left) { state.phase = phase; state.left = left; state.events.push({ type: phase }); for (const r of state.robots) { r.wish = 0; r.pushed = false; r.hold = false; } }
export const double = (state) => (state.phase === 'hand' && state.left <= LAST || state.phase === 'over' ? 2 : 1);

// ---- what one can take, where one can place ----
export function takes(state, side) {
  const list = []; SOURCES.forEach((s, i) => { const have = state.sources[i]; if (s.side === side && have.count > 0) list.push({ kind: s.kind, i, x: s.x, y: s.y, high: s.kind === 'stack' ? (have.count - 1) * NEST : 0 }); });
  state.loose.forEach((c) => { if (c.side === side && !c.taken) list.push({ kind: 'loose', id: c.id, x: c.x, y: c.y, high: 0 }); }); return list;
}
const same = (a, b) => a && b && a.kind === b.kind && a.i === b.i && a.id === b.id;
function choose(state, r, input) {
  const mx = input.x || 0, my = input.y || 0, push = hyp(mx, my), to = (p) => { const dx = p.x - r.x, dy = p.y - r.y, d = hyp(dx, dy) || 1e-6; return { d, way: push > 0.1 ? (dx * mx + dy * my) / (d * push) : 0 }; };
  if (r.arm === 'reach' || r.arm === 'turn') return;
  if (r.cone) {
    if (input.pole >= 0) { r.pole = input.pole; return; } // (a pole that is ours already needs no second cone: every cone turns one)
    const stay = hyp(input.x || 0, input.y || 0) > 0.08 ? 0.09 : 0.30; // (the hand has chosen: letting go does not change it)
    let best = -1, least = Infinity; POLES.forEach((p, i) => { const have = state.poles[i]; if (have.locked || have.owner === r.side && !r.cone.white) return; const { d, way } = to(p), cost = d - 0.22 * way * Math.min(1, d) - (i === r.pole ? stay : 0); if (cost < least) { least = cost; best = i; } }); r.pole = best; r.source = null;
  } else {
    const list = takes(state, r.side); let best = null, least = Infinity; for (const s of list) { if (input.source && same(input.source, s)) { best = s; break; } const { d, way } = to(s), cost = Math.max(d, BOT.reach[0]) + (s.kind === 'loose' && d < BOT.reach[0] && Math.min(Math.abs(r.x), Math.abs(r.y)) > 1.35 ? 0.4 : 0) - /* (in a corner it cannot back off from a cone that lies too near) */ 0.25 * way + (s.kind === 'last' ? -0.15 : 0) - (same(s, r.source) ? 0.12 : 0); if (cost < least) { least = cost; best = s; } } r.source = best; r.pole = -1;
  }
}
// where the ring holds the cone, seen from above, and how fast that point goes
export function ringOf(r, lift = r.lift) { const b = behind(lift), c = Math.cos(r.a), s = Math.sin(r.a), dx = -b * c - BOT.side * s, dy = -b * s + BOT.side * c; return { x: r.x + dx, y: r.y + dy, vx: r.vx - r.w * dy, vy: r.vy + r.w * dx }; }
export const wanted = (r) => (r.pole >= 0 ? LIFT[POLES[r.pole].size] : 0);
// how far the cone would come down beside the pole if one pressed now and kept going like this, m (lead: seconds until the ring lets go)
export function off(state, r, lead = r.arm === 'turn' ? Math.max(0, TIME.turn - r.t) : TIME.turn) { if (r.pole < 0) return Infinity; const p = POLES[r.pole], lift = wanted(r), at = ringOf(r, lift), t = lead + Math.sqrt(2 * Math.max(0, edge(lift) - p.h) / G); return hyp(at.x + at.vx * t - p.x, at.y + at.vy * t - p.y); }

// Which pole stands between the claw and the cone it would take: 0 none, 1 one on its left side, -1 on its right side.
export function inWay(r, far) { const c = Math.cos(r.a), q = Math.sin(r.a); for (const p of POLES) { const x = (p.x - r.x) * c + (p.y - r.y) * q, y = -(p.x - r.x) * q + (p.y - r.y) * c - BOT.side; if (x > 0.25 && x < far && Math.abs(y) < 0.055) return y >= 0 ? 1 : -1; } return 0; }
// Would the claw take the cone if one pressed now? (the ring under the cone is green then, and only then)
export function ready(r) { const s = r.source; if (!s || r.cone) return false; const far = hyp(s.x - r.x, s.y - r.y); return far > BOT.reach[0] - 0.02 && far < BOT.reach[1] && Math.abs(r.miss) < 0.12 && !inWay(r, far); }

// ---- one robot ----
function move(state, r, input, dt) {
  let mx = clamp(input.x || 0, -1, 1), my = clamp(input.y || 0, -1, 1); const much = hyp(mx, my); if (much > 1) { mx /= much; my /= much; } const hands = much > 0.08;
  choose(state, r, input); r.held = input.act ? r.held + dt : 0; const pressed = !!input.act && !r.pushed; r.pushed = !!input.act; if (pressed) r.wish = TIME.wish; else r.wish = Math.max(0, r.wish - dt);
  // ---- which way it turns: the claw to a cone, the back to a pole, by hand if somebody wants to ----
  let face = null, far = Infinity, bear = 0; const goal = r.cone && r.arm !== 'reach' ? POLES[r.pole] : r.arm === 'reach' ? r.grab : r.source;
  if (goal) { const dx = goal.x - r.x, dy = goal.y - r.y; far = hyp(dx, dy); bear = Math.atan2(dy, dx); const lean = Math.asin(clamp(-BOT.side / Math.max(far, 0.08), -1, 1)); if (r.cone && r.arm !== 'reach') { if (far > 0.09) face = bear - Math.PI - lean; } else if (far < 2.4 || !hands) face = bear + lean; else face = Math.atan2(my, mx); }
  else if (hands) face = Math.atan2(my, mx);
  if (r.arm === 'bring' && r.t < 0.32) face = null; // (first the claw comes back in)
  let spin = 0; if (input.turn) spin = clamp(input.turn, -1, 1) * DRIVE.turn * 0.75; else if (face !== null) { const miss = wrap(face - r.a); r.miss = miss; spin = clamp(Math.sign(miss) * Math.sqrt(2 * DRIVE.swing * 0.45 * Math.abs(miss)), -Math.min(DRIVE.turn, 14 * Math.abs(miss)), Math.min(DRIVE.turn, 14 * Math.abs(miss))); }
  // Caught between a pole, a slide and a wall while the hand wants to get away: after a moment it stands square to the walls, so it is at its narrowest and slips out.
  const away = hands && !input.turn && ['empty', 'bring', 'loaded', 'lower'].includes(r.arm) && !input.act && r.wish === 0 && !(goal && mx * Math.cos(bear) + my * Math.sin(bear) > 0.5 * much); r.stall = away && hyp(r.x - r.from[0], r.y - r.from[1]) < 0.12 * dt ? r.stall + dt : Math.max(0, r.stall - 0.4 * dt); r.from[0] = r.x; r.from[1] = r.y; if (r.stall > 0.3) { r.square = 0.8; r.stall = 0.3; }
  if (r.square > 0) { r.square -= dt; if (away) { const miss = wrap(Math.round(r.a / (Math.PI / 2)) * (Math.PI / 2) - r.a); spin = clamp(9 * miss, -DRIVE.turn, DRIVE.turn); } else r.square = 0; }
  // It cannot turn that way: it goes round the other way.
  if (Math.abs(wrap(r.a - r.mark)) > 0.05 || Math.abs(spin) < 0.6) { r.mark = r.a; r.jam = 0; } else if ((r.jam += dt) > 0.28) { r.jam = 0; r.back = r.back > 0 ? 0 : 0.7; r.mark = r.a; } if (r.back > 0) { r.back -= dt; spin *= -0.8; }
  r.w += clamp(spin - r.w, -DRIVE.swing * dt, DRIVE.swing * dt);
  // ---- where it drives ----
  const lifted = r.lift > 0.12, raised = ['raise', 'up', 'turn'].includes(r.arm); let top = lifted ? DRIVE.top + (DRIVE.lifted - DRIVE.top) * Math.min(1, (r.lift - 0.12) / 0.4) : DRIVE.top; if (r.arm === 'reach') top = Math.min(top, 0.25);
  let vx = mx * top, vy = my * top; { const c = Math.cos(r.a), s = Math.sin(r.a), ahead = vx * c + vy * s, aside = (-vx * s + vy * c) * DRIVE.side; vx = ahead * c - aside * s; vy = ahead * s + aside * c; }
  // A pole stands in its way: it goes round it, on the side where less of it is caught and where there is room. (Not round the pole it wants to put its cone on, unless the hand keeps on pushing.)
  if (r.post) {
    const { post } = r, px = post.x - r.x, py = post.y - r.y, ux = mx / (Math.min(1, much) || 1), uy = my / (Math.min(1, much) || 1), aside = ux * py - uy * px, mine = r.cone && r.pole === post.i; post.t -= dt; post.long += dt;
    if (!hands || post.t <= 0 || ux * px + uy * py < 0.05 || r.arm === 'turn' || r.arm === 'reach') { if (post.t <= 0 || !hands) { r.post = null; r.glide = 0; } }
    else if ((!mine || post.long > 0.5 && !input.act) && r.vx * ux + r.vy * uy < 0.5 * top * Math.min(1, much)) {
      const c = Math.cos(r.a), s = Math.sin(r.a), half = Math.abs(-uy * c + ux * s) * (BOT.front + BOT.back) / 2 + Math.abs(uy * s + ux * c) * BOT.half, room = (way) => { const wx = uy * way, wy = -ux * way, to = half + ROD + 0.02 - way * aside; const x = r.x + wx * to, y = r.y + wy * to; return Math.abs(x) < HALF - 0.25 && Math.abs(y) < HALF - 0.25 && SOURCES.every((one, i) => one.kind !== 'chute' && !state.sources[i].count || hyp(one.x - x, one.y - y) > 0.32); }; // (way 1: to the right of where the hand points)
      if (!r.glide) { r.glide = aside >= 0 ? 1 : -1; if (!room(r.glide) && room(-r.glide)) r.glide *= -1; } else if (post.long > 0.7 && hyp(r.vx, r.vy) < 0.1) { r.glide *= -1; post.long = 0.2; }
      vx = (uy * r.glide * 0.85 + ux * 0.22) * top; vy = (-ux * r.glide * 0.85 + uy * 0.22) * top;
    }
  }
  // Close to its place the robot finds the last few centimetres itself: with the hand off the keys, or as long as the button is held.
  const going = r.arm === 'turn' && hyp(...r.go) > 0.2; if (going) [vx, vy] = r.go; // (while the ring turns the robot keeps to what it was doing: the hand may already ask for the next thing)
  else if (goal && !input.turn && (!hands || input.act || r.arm === 'turn' || r.wish > 0 && !r.cone && r.arm === 'empty' && far < BOT.reach[1] && inWay(r, far)) && r.arm !== 'bring') {
    const c = Math.cos(bear), s = Math.sin(bear); let gap = null;
    if (r.cone && (raised || input.act)) { const want = hyp(behind(wanted(r)), BOT.side); if (far < 0.62) gap = far - want; } else if (!r.cone && (input.act || r.arm === 'reach' || r.wish > 0) && far < 1.45) gap = far > BOT.reach[1] - 0.04 ? far - BOT.reach[1] + 0.04 : far < BOT.reach[0] + 0.04 ? far - BOT.reach[0] - 0.04 : 0;
    const beside = !r.cone && r.arm === 'empty' && far > BOT.reach[0] - 0.06 && far < BOT.reach[1] + 0.06 ? inWay(r, far) : 0; if (beside) { vx = vy = 0; gap = 0; } // (a pole before the claw: it steps aside)
    if (gap !== null) { const pull = clamp(gap * 9, -0.55, 0.55), keep = hands && r.arm !== 'turn' ? (raised ? 0.12 : 0.35) : 0; vx = vx * keep + pull * c; vy = vy * keep + pull * s; if (beside) { vx += s * beside * 0.55; vy -= c * beside * 0.55; r.wish = r.wish > 0 ? Math.max(r.wish, 0.12) : 0; } }
  }
  const dx = vx - r.vx, dy = vy - r.vy, need = hyp(dx, dy), slow = hyp(vx, vy) < hyp(r.vx, r.vy), force = (slow ? DRIVE.brake : DRIVE.gain) * (lifted ? 0.72 : 1) * dt, k = need > force ? force / need : 1; r.vx += dx * k; r.vy += dy * k;
  r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.w * dt; r.roll += (r.vx * Math.cos(r.a) + r.vy * Math.sin(r.a)) * dt; r.slip += (-r.vx * Math.sin(r.a) + r.vy * Math.cos(r.a)) * dt; r.shook = Math.max(0, r.shook - dt);
  arm(state, r, pressed, dt, far);
}
function into(r, name) { r.arm = name; r.t = 0; }
function arm(state, r, pressed, dt, far) {
  r.t += dt; const say = (type, more) => state.events.push({ type, k: r.k, ...more });
  if (r.arm === 'empty' || r.arm === 'lower') {
    if (r.arm === 'lower') { r.lift = Math.max(0, r.lift - dt / TIME.lower); r.turn = Math.max(0, r.turn - dt / 0.22); if (r.lift === 0 && r.turn === 0) into(r, 'empty'); }
    if (r.arm === 'empty' && r.source && (r.wish > 0 || r.pushed)) {
      const s = r.source, there = far > BOT.reach[0] - 0.02 && far < BOT.reach[1] + 0.015, still = hyp(r.vx, r.vy) < 0.75, fits = there && still && Math.abs(r.miss ?? 1) < 0.10; r.calm = fits ? r.calm + dt : 0; // (a press takes at once; a button that is only held takes a moment later: it works, but a good press is better)
      if (fits && (r.wish > 0 || r.calm > TIME.patient)) { if (!inWay(r, far)) { r.grab = { ...s, far }; r.wish = 0; into(r, 'reach'); say('reach'); } }
      else if (pressed && far > 1.6) say('far');
    } else if (pressed && r.arm === 'empty' && !r.source) say('far');
  } else if (r.arm === 'reach') {
    if (r.t >= TIME.reach) {
      const g = r.grab, now = takes(state, r.side).find((s) => same(s, g));
      if (now && far > BOT.reach[0] - 0.05 && far < BOT.reach[1] + 0.05 && Math.abs(r.miss ?? 1) < 0.14) {
        g.far = far; g.high = now.high; r.cone = { white: false };
        if (g.kind === 'loose') { const c = state.loose.find((one) => one.id === g.id); r.cone.white = c.white; state.loose.splice(state.loose.indexOf(c), 1); } else { const s = state.sources[g.i]; s.count--; s.wait = TIME.hand; r.cone.white = g.kind === 'last'; }
        into(r, 'bring'); say('take', { white: r.cone.white, kind: g.kind, i: g.i });
      } else { r.grab = null; into(r, 'empty'); say('slip'); }
    }
  } else if (r.arm === 'bring') { if (r.t >= TIME.bring) { into(r, 'loaded'); r.grab = null; say('ready'); } }
  else if (r.arm === 'loaded') { r.lift = Math.max(0, r.lift - dt / TIME.lower); if (r.pole >= 0 && (r.wish > 0 && far < 1.5 || r.pushed && far < 0.5)) { r.wish = 0; into(r, 'raise'); r.settled = 0; r.hold = r.pushed; say('lift', { pole: r.pole }); } else if (pressed) say('far'); }
  else if (r.arm === 'raise' || r.arm === 'up') {
    const want = wanted(r); r.lift += clamp(want - r.lift, -dt / TIME.raise, dt / TIME.raise); if (!r.pushed) r.hold = false; const up = Math.abs(want - r.lift) < 1e-6; if (up && r.arm === 'raise') { into(r, 'up'); say('up'); } else if (!up && r.arm === 'up') r.arm = 'raise';
    const miss = off(state, r); r.settled = miss < 0.022 && hyp(r.vx, r.vy) < 0.12 ? r.settled + dt : Math.max(0, r.settled - 0.3 * dt);
    if (up && (r.wish > 0 && !r.hold || r.pushed && r.settled > TIME.settle)) { r.wish = 0; r.go = [r.vx, r.vy]; into(r, 'turn'); say('turn'); }
    else if (!up && pressed && want - r.lift > 0.42) r.wish = 0; // (a press long before the lift is up is not kept: it would let go anywhere)
  } else if (r.arm === 'turn') { r.turn = Math.min(1, r.t / (TIME.turn - 0.04)); if (r.t >= TIME.turn) letGo(state, r); }
}
function letGo(state, r) {
  const at = ringOf(r), z = edge(r.lift), p = POLES[r.pole], have = state.poles[r.pole], t = Math.sqrt(2 * Math.max(0, z - p.h) / G), ex = at.x + at.vx * t - p.x, ey = at.y + at.vy * t - p.y, miss = hyp(ex, ey), white = r.cone.white, on = miss < FIT.catch && !have.locked;
  state.falls.push({ k: r.k, side: r.side, white, pole: on ? r.pole : -1, x: at.x, y: at.y, z, vx: at.vx, vy: at.vy, ex, ey, miss, t: 0, hit: t, rest: on ? FOOT + have.stack.length * NEST : 0, clean: miss < FIT.clean, double: double(state), counted: false, n: have.stack.length });
  r.cone = null; r.pole = -1; into(r, 'lower'); state.events.push({ type: 'drop', k: r.k, on, miss });
}
function lose(state, r) { const at = ringOf(r, Math.max(0.3, r.lift)); state.loose.push(cone(state, r.side, r.cone.white, at.x, at.y, r.vx * 0.5 + 0.5 * (random(state) - 0.5), r.vy * 0.5 + 0.5 * (random(state) - 0.5), edge(r.lift))); r.cone = null; r.pole = -1; into(r, 'lower'); r.shook = 0.8; if (!r.k) state.tally.knocked++; state.events.push({ type: 'knocked', k: r.k }); }
function cone(state, side, white, x, y, vx, vy, z = 0) { state.made = (state.made ?? 0) + 1; return { id: state.made, side, white, x: clamp(x, -HALF + 0.06, HALF - 0.06), y: clamp(y, -HALF + 0.06, HALF - 0.06), vx, vy, z, vz: 0, spin: random(state) * 6, age: 0 }; }

// ---- cones in the air and on the floor ----
function cones(state, dt) {
  for (const f of state.falls) {
    f.t += dt; if (!f.counted && f.t >= f.hit) { f.counted = true; if (f.pole >= 0) land(state, f); else { const back = 0.35 / Math.max(0.05, f.miss); state.loose.push(cone(state, f.side, f.white, f.x + f.vx * f.hit + f.ex * 0.3, f.y + f.vy * f.hit + f.ey * 0.3, f.vx * 0.4 + f.ex * back, f.vy * 0.4 + f.ey * back, Math.max(0.05, f.z - 0.5 * G * f.hit * f.hit))); f.done = true; if (!f.k) state.tally.missed++; state.events.push({ type: 'miss', k: f.k, x: f.x, y: f.y }); } }
    if (f.pole >= 0 && f.counted && f.z - 0.5 * G * 0.75 * f.t * f.t <= f.rest) { if (!f.done) state.events.push({ type: 'clack', k: f.k, pole: f.pole }); f.done = true; }
  }
  state.falls = state.falls.filter((f) => !f.done);
  for (const c of state.loose) {
    c.age += dt; if (c.z > 0) { c.vz -= G * dt; c.z += c.vz * dt; if (c.z <= 0) { c.z = 0; if (c.vz < -0.9) { c.vz *= -0.28; state.events.push({ type: 'floor', x: c.x, y: c.y, hard: Math.min(1, -c.vz) }); } else c.vz = 0; } }
    const v = hyp(c.vx, c.vy), less = v > 0 ? Math.max(0, 1 - (c.z > 0 ? 0.3 : 2.6) * dt / v) : 0; c.vx *= less; c.vy *= less; c.x += c.vx * dt; c.y += c.vy * dt;
    for (const r of state.robots) if (!r.out && c.z < 0.2) { const co = Math.cos(r.a), s = Math.sin(r.a), x = (c.x - r.x) * co + (c.y - r.y) * s, y = -(c.x - r.x) * s + (c.y - r.y) * co, qx = clamp(x, -BOT.back, BOT.front), qy = clamp(y, -BOT.half, BOT.half), d = hyp(x - qx, y - qy); if (d < 0.05) { let nx = x - qx, ny = y - qy; if (d < 1e-6) { const [side, way] = Math.abs(y) / BOT.half > Math.abs(x) / BOT.front ? [0, 1] : [1, 0]; nx = side * Math.sign(x); ny = way * Math.sign(y); } else { nx /= d; ny /= d; } const push = d < 1e-6 ? 0.02 : 0.05 - d, wx = nx * co - ny * s, wy = nx * s + ny * co, along = (r.vx - c.vx) * wx + (r.vy - c.vy) * wy; c.x += wx * push; c.y += wy * push; if (along > 0) { c.vx += wx * along * 1.1; c.vy += wy * along * 1.1; } } }
    for (const p of POLES) { const dx = c.x - p.x, dy = c.y - p.y, d = hyp(dx, dy); if (d < 0.063 && c.z < p.h) { const n = d < 1e-6 ? [1, 0] : [dx / d, dy / d]; c.x = p.x + n[0] * 0.063; c.y = p.y + n[1] * 0.063; } } c.x = clamp(c.x, -HALF + 0.055, HALF - 0.055); c.y = clamp(c.y, -HALF + 0.055, HALF - 0.055);
  }
  if (state.loose.length > 10) { const i = state.loose.findIndex((c) => !c.white && c.age > 6); if (i >= 0) state.loose.splice(i, 1); }
}
function land(state, f) {
  const have = state.poles[f.pole], was = have.owner, before = state.lines.map((l) => l.length); have.stack.push({ side: f.side, white: f.white }); have.owner = f.side; if (f.white) have.locked = true;
  const points = (was === f.side ? 0 : POLES[f.pole].points * f.double) + (f.white ? LOCK : 0); state.cones[f.side] += points; count(state); if (!f.k) { state.tally.placed++; if (f.clean) state.tally.clean++; if (state.phase === 'own') state.tally.own++; }
  state.events.push({ type: 'placed', k: f.k, side: f.side, pole: f.pole, points, double: f.double > 1, flip: was >= 0 && was !== f.side, first: was < 0, clean: f.clean, white: f.white });
  for (const side of [0, 1]) { const n = state.lines[side].length - before[side]; if (n) state.events.push({ type: n > 0 ? 'line' : 'broken', side, many: Math.abs(n), k: f.k, pole: f.pole }); }
}
export function count(state) { for (const side of [0, 1]) { state.held[side] = state.poles.filter((p) => p.owner === side).length; state.lines[side] = LINES.flatMap((line, i) => (line.every((k) => state.poles[k].owner === side) ? [i] : [])); state.scores[side] = state.cones[side] + state.parks[side] + POLE * state.held[side] + LINE * state.lines[side].length; } state.score = state.scores[0]; state.tally.best = Math.max(state.tally.best, state.lines[0].length); }

// ---- who runs into what ----
const INERTIA = (0.516 ** 2 + 0.468 ** 2) / 12;
function against(state) {
  const { robots } = state;
  for (const r of robots) {
    if (r.out) continue; const c = Math.cos(r.a), s = Math.sin(r.a), bump = (nx, ny, deep, into, cx, cy) => { // (at the point cx, cy from its middle: a robot that catches a corner is turned by it, and slips through)
      r.x += nx * deep; r.y += ny * deep; const v = (r.vx - r.w * cy) * nx + (r.vy + r.w * cx) * ny; if (v >= 0) return; const lever = cx * ny - cy * nx, j = -1.12 * v / (1 + lever * lever / INERTIA); r.vx += nx * j; r.vy += ny * j; r.w += j * lever / INERTIA; if (v < -0.35) state.events.push({ type: 'bump', k: r.k, hard: Math.min(1, -v), into }); };
    const post = (x, y, thick, i = -1) => { const dx = x - r.x, dy = y - r.y, px = dx * c + dy * s, py = -dx * s + dy * c, qx = clamp(px, -BOT.back, BOT.front), qy = clamp(py, -BOT.half, BOT.half), d = hyp(px - qx, py - qy); if (d >= thick) return; let nx, ny, deep;
      if (d > 1e-6) { nx = -(px - qx) / d; ny = -(py - qy) / d; deep = thick - d; } else { const gaps = [[BOT.front - px, -1, 0], [px + BOT.back, 1, 0], [BOT.half - py, 0, -1], [py + BOT.half, 0, 1]].sort((a, b) => a[0] - b[0])[0]; [deep, nx, ny] = gaps; deep += thick; }
      if (i >= 0) { if (r.post?.i === i) r.post.t = 0.10; else r.post = { i, x, y, t: 0.10, long: 0 }; }
      bump(nx * c - ny * s, nx * s + ny * c, deep, 'pole', qx * c - qy * s, qx * s + qy * c); };
    POLES.forEach((p, i) => { if (Math.abs(p.x - r.x) < 0.42 && Math.abs(p.y - r.y) < 0.42) post(p.x, p.y, ROD, i); }); SOURCES.forEach((one, i) => { if (one.kind === 'chute' || one.kind === 'last' && state.sources[i].count || one.kind === 'stack' && state.sources[i].count) if (Math.abs(one.x - r.x) < 0.5 && Math.abs(one.y - r.y) < 0.5) post(one.x, one.y, one.kind === 'chute' ? 0.07 : 0.055); });
    for (const x of [-BOT.back, BOT.front]) for (const y of [-BOT.half, BOT.half]) { const cx = x * c - y * s, cy = x * s + y * c, wx = r.x + cx, wy = r.y + cy; if (wx > HALF) bump(-1, 0, wx - HALF, 'wall', cx, cy); if (wx < -HALF) bump(1, 0, -HALF - wx, 'wall', cx, cy); if (wy > HALF) bump(0, -1, wy - HALF, 'wall', cx, cy); if (wy < -HALF) bump(0, 1, -HALF - wy, 'wall', cx, cy); }
  }
  for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
    const a = robots[i], b = robots[j]; if (a.out || b.out || hyp(a.x - b.x, a.y - b.y) > 0.76) continue; const box = (r) => { const c = Math.cos(r.a), s = Math.sin(r.a), m = (BOT.front - BOT.back) / 2; return { x: r.x + m * c, y: r.y + m * s, u: [c, s], v: [-s, c], hu: (BOT.front + BOT.back) / 2, hv: BOT.half }; }, A = box(a), B = box(b), dx = B.x - A.x, dy = B.y - A.y; let least = Infinity, n = null;
    for (const w of [A.u, A.v, B.u, B.v]) { const half = (o) => o.hu * Math.abs(o.u[0] * w[0] + o.u[1] * w[1]) + o.hv * Math.abs(o.v[0] * w[0] + o.v[1] * w[1]), d = dx * w[0] + dy * w[1], deep = half(A) + half(B) - Math.abs(d); if (deep <= 0) { n = null; least = -1; break; } if (deep < least) { least = deep; n = d < 0 ? [-w[0], -w[1]] : w; } }
    if (!n || least < 0) continue; a.x -= n[0] * least / 2; a.y -= n[1] * least / 2; b.x += n[0] * least / 2; b.y += n[1] * least / 2; const v = (a.vx - b.vx) * n[0] + (a.vy - b.vy) * n[1]; if (v <= 0) continue;
    const p = v * 0.58; a.vx -= n[0] * p; a.vy -= n[1] * p; b.vx += n[0] * p; b.vy += n[1] * p; if (v > 0.3) state.events.push({ type: 'bump', k: i, other: j, hard: Math.min(1, v / 1.6), into: 'robot' });
    if (v > KNOCK) for (const r of [a, b]) if (r.cone && r.lift > 0.45 && r.arm !== 'turn') lose(state, r);
  }
}

// input: { x, y } the way to drive (-1 to 1, to the right and away), act (the one button), turn (by hand), and for the plan { program, go }
// fast: while the robots work by themselves, four steps in one
export function step(state, input = {}) {
  state.events.length = 0; forward(state, input); if (input.fast) for (let i = 1; i < FAST && state.phase === 'own'; i++) forward(state, input);
}
function forward(state, input) { // (an event has no `n`: the runner takes that for a number in a row and drops what is not higher)
  const dt = STEP; state.time += dt;
  if (state.phase === 'plan') { if (input.program) state.program = input.program; if (input.go) { state.minds[0] = newMind(state, 0, 0.6, state.program); begin(state, 'ready', READY); } return; }
  state.left = Math.max(0, state.left - dt); const free = state.phase === 'own' || state.phase === 'hand';
  if (state.phase === 'hand') { const before = state.left + dt; if (before > LAST && state.left <= LAST) { state.last = true; SOURCES.forEach((s, i) => { if (s.kind === 'last') state.sources[i].count = 1; }); state.events.push({ type: 'last' }); } if (state.left < 10 && Math.ceil(before) !== Math.ceil(state.left) && state.left > 0) state.events.push({ type: 'tick' }); }
  if (free) SOURCES.forEach((s, i) => { const one = state.sources[i]; if (s.kind === 'chute' && !one.count && (one.wait -= dt) <= 0) { one.count = 1; state.events.push({ type: 'hand', i, side: s.side }); } });
  for (const r of state.robots) if (!r.out) move(state, r, !free ? {} : r.k === 0 && state.phase === 'hand' ? input : think(state, r.k, state.minds[r.k], dt), dt);
  against(state); against(state); cones(state, dt);
  if (state.phase === 'own' && !state.solo) { const still = !state.falls.length && state.robots.every((r) => r.out || !state.minds[r.k].program[state.minds[r.k].at] && Math.hypot(r.vx, r.vy) < 0.05); state.rest = still ? (state.rest || 0) + dt : 0; if (state.rest > 1) state.left = 0; } // (thirty seconds at most: when all four have done what they were told, nobody has to wait)
  if (state.left > 0 || state.phase === 'over') return;
  if (state.phase === 'ready') begin(state, 'own', OWN);
  else if (state.phase === 'own') { park(state); if (state.solo) begin(state, 'over', 0); else begin(state, 'switch', SWITCH); }
  else if (state.phase === 'switch') { state.robots[0].wish = 0; begin(state, 'hand', HAND); }
  else if (state.phase === 'hand') { begin(state, 'over', 0); state.overAt = state.time; park(state); }
}
function park(state) { for (const r of state.robots) if (!r.out && parked(r, r.side)) { state.parks[r.side] += PARK; state.events.push({ type: 'park', k: r.k, side: r.side }); } count(state); }
export function result(state) {
  if (state.phase !== 'over' || state.solo || state.falls.length && state.time - state.overAt < 1.5 || state.time - state.overAt < 0.7) return null; const [us, them] = state.scores, [a, b] = state.lines, won = us > them || us === them && (a.length > b.length || a.length === b.length && state.held[0] > state.held[1]);
  return { ok: won, finished: true, score: us, them, level: state.level, poles: state.held[0], lines: a.length, theirs: [state.held[1], b.length], ...state.tally };
}
export const bot = (skill = 1) => { let mind = null; return (state) => { if (state.phase === 'plan') { mind = null; return { program: defaultProgram(0, 1), go: state.time > 0.4 }; } if (state.phase !== 'hand') return {}; mind ||= newMind(state, 0, skill, []); return think(state, 0, mind, STEP); }; };
