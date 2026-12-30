// STRAIGHT UP (javelin): a race of four aircraft that take off standing on their tails and then tip over to fly. One button changes between the two ways of
// flying: held, the aircraft stands up; let go, it lies down and flies. Upright it is slow and exact, climbs, and gets through tight places; laid over it is fast and
// needs speed to stay up. Standing up is the brake and throws it upwards, tipping over too low costs height, and the moment for each is the whole skill.
// How it flies: jet-flight.js. The course: jet-course.js. Notes for the scene, findings: tools/studio-play-20270119/jet.md.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game, made up for play. The real Javelin is in progress; nothing in here says anything about it.
import { chance, clamp, mix, scatter } from './race-core.js';
import { PADS, gateAt, placeAt, road, thingAt } from './jet-course.js';
import { BODY, DRAFT, DRIFT, FLOOR, HANG, STEP, brake, drift, effort, fly, grip, hand, newFlyer } from './jet-flight.js';
export { STEP, effort };

export const TIME_MOST = 130;      // s, then the race is called off (PLAY, like every number in this file)
export const RIM = 0.45;           // m, how thick the frame of a gate is to whoever flies into it
export const SCREEN = Object.freeze({ half: 9, high: 7 }); // m to each side of the line and above it: the wall in which a door or the slot is; past it one has only missed the gate
export const HARD = 15;            // m/s: faster than this into something solid is a crash, slower a bump
export const OUT = Object.freeze({ miss: 2, crash: 2.6 }); // s until one hangs before the gate again
export const HOME = 1.4;           // s of that in which one of the three others glides back to it, in sight
export const BACK = 6;             // m before the gate, upright; never farther on than where it went wrong
export const GUARD = Object.freeze({ back: 0.7, bump: 0.6, stall: 1 }); // s the autopilot keeps it upright: put back before a gate; after a bump into something solid; fallen out of a climb
export const STUCK = 3;            // bumps at the same gate, then it is carried back like after a miss; and lost twice at the same gate it is put down behind it: nobody gets stuck
export const WALL = Object.freeze({ bump: 10.5, crash: 15.5, left: 0.35 }); // m/s into the far wall of a shaft: from here on it hurts, from here on it is a crash; the speed that is left
export const CLIP = 0.7;           // of the speed that is left after touching a frame

// ---- the chain: braking late, leaving early, a rim by a hand's breadth, out of a slipstream. A touch, a miss or a crash ends it ----
export const LATE = 1.25;          // s: the button went down no longer ago than this when the first gate of a tight place is passed
export const EARLY = Object.freeze([-2.5, 2.5]); // m about the end of a tight place: let go in there and got away without a touch
export const CLOSE = Object.freeze({ clear: 0.5, speed: 20 }); // m of air left to the frame, m/s
export const CAREFUL = 0.5;        // s that the lamp (state.cue) is early: whoever follows it gets through clean, whoever knows better is quicker
export const CHAIN = 6;            // links at the most; each is worth 0.55 m/s (jet-flight.js, LINK), until something is touched
export const POINTS = 40, FUSE = 6; // the points run beside it, exactly as the interface writes them: 40 a skill, their sum times their number. s without a new one, or the sixth, and they are safe ("banked"); touched before that, and they are gone
export const PLACES = Object.freeze([4000, 2500, 1500, 800]);
export const PAR = 110, SECOND = 60; // s, points for every second under it

// ---- the three others ----
// The same aircraft and the same rules; only the habits differ. early: s by which they stand up too soon (plus) or too late; slip: s of scatter; leave: m behind the end of
// a tight place where they tip over; aim: how far from the middle of a gate, as a share of the room in it; know: how much of a bend, a throw or a sinking they steer against
// beforehand; pace: a share of the thrust and top speed; form: s by which a whole race of theirs is braver or more careful; tires: see TIRED. They never look at the visitor: nobody waits, nobody is pulled along.
// Clean they are nearly as fast as each other, one in the tight places, one on the straights, one a little everywhere: so they keep changing places.
export const RIVALS = Object.freeze([
  { name: 'RED', about: 'Brakes late', early: -0.02, slip: 0.4, form: 0.1, leave: 1, aim: 0.85, know: 0.75, calm: 0.27, pace: 0.975, tires: 0.96 },
  { name: 'YELLOW', about: 'Quick on the straights', early: 0.3, slip: 0.4, form: 0.1, leave: 4, aim: 0.9, know: 0.7, calm: 0.28, pace: 1.095, tires: 0.95 },
  { name: 'GREEN', about: 'Seldom wrong', early: 0.15, slip: 0.25, form: 0.1, leave: 2.5, aim: 0.5, know: 0.8, calm: 0.25, pace: 1.025, tires: 0.97 },
]);
export const TIRED = Object.freeze({ from: 0.64, slip: 1.5 }); // from here on, as a share of the course, each of them loses pace (`tires`, times its pace) and misjudges more, wherever the visitor is: so it can be caught
// Now and then one gets a place quite wrong, and which one is settled by the seed before anybody takes off: it goes wide of a gate and has to come back to it (four seconds), or it
// stays upright too long behind a tight place and tips over late (one to two). In every race one of the three has a good day, one an ordinary and one a bad one; nobody can tell which before it shows.
export const WRONG = Object.freeze({ wide: [0, 0.7, 2], late: [0.5, 1.5, 3], pace: [1.045, 1, 0.965], long: [9, 20], by: 1.9, // on a good, an ordinary and a bad day: how often it goes wide and tips over late, on average; how fast it is. long: m that it tips over too late; by: m beside the frame
  gates: [2, 5, 6, 14, 15, 16, 17, 18, 19, 20, 24, 25], tights: [0, 2, 3, 4] }); // where it happens
export function days(seed) {
  const draw = [0, 1, 2].sort((a, b) => chance(seed + 400, a) - chance(seed + 400, b)); return RIVALS.map((h, k) => {
    const kind = draw.indexOf(k), day = { kind, pace: h.pace * WRONG.pace[kind], off: {}, wide: {} }, own = seed + 410 + 7 * k, often = (mean, n) => Math.floor(mean + chance(own, n));
    const some = (list, n, from) => list.map((one, i) => [chance(own + 1, from + i), one]).sort((a, b) => a[0] - b[0]).slice(0, n).map(([, one]) => one); // so many of the list, each once
    for (const gate of some(WRONG.gates, often(WRONG.wide[kind], 1), 0)) day.wide[gate] = 1; for (const tight of some(WRONG.tights, often(WRONG.late[kind], 2), 20)) day.off[tight] = mix(...WRONG.long, chance(own + 2, tight)); return day;
  });
}

export function create({ seed = 1 } = {}) {
  const way = road(), flyers = PADS.map((u, k) => ({
    ...newFlyer(u), name: k ? RIVALS[k - 1].name : 'BLUE', about: k ? RIVALS[k - 1].about : 'You',
    off: false, gate: 0, auto: 0, held: 0, let: 9, out: null, hop: null, dizzy: 0, scraped: 9, bumped: 9, tries: 0, lost: 0, // off the pad; the next gate; s the autopilot still holds it upright; s the button has been down, and up
    place: k + 1, gap: 0, finish: null, knocks: 0, misses: 0, crashes: 0, longest: 0,
  }));
  const state = { game: 'jet', seed, tick: 0, time: 0, length: way.finish, flyers, days: days(seed), next: [], cue: null, share: 0, score: 0, run: { n: 0, left: 0 }, done: false, ended: null, events: [] };
  state.next = ahead(state); state.cue = coach(state); return state;
}

// The gates that come, nearest first: where the middle is, how far, how many seconds.
function ahead(state) {
  const way = road(), [mine] = state.flyers, out = [];
  for (let k = mine.gate; k < way.gates.length && out.length < 3; k++) { const gate = way.gates[k], distance = Math.max(0, gate.s - mine.s), { u, w } = gateAt(gate, state.time); out.push({ index: k, kind: gate.kind, tight: gate.tight, distance, time: distance / Math.max(HANG, mine.v), u, w }); }
  return out;
}
// What the button should do: be held ('up') or not ('over'), and in how many seconds the other way round. `tight`: the place it is about.
const BERTHS = [[0, 0, 12], [-5, 1.6, 20], [2.9, 2.2, 25], [-10, 0.4, 30]]; // m to the left of the line, over it, and where it stands up behind the finish
function coach(state) {
  const way = road(), [mine] = state.flyers; if (!mine.off) return { want: 'up', in: 0, tight: null, pad: true }; if (mine.gate === 0) return { want: 'up', in: Math.max(0, way.gates[0].s - mine.s) / HANG, tight: null, pad: true };
  const next = way.tights.find((one) => mine.s < one.to); if (!next) return { want: 'over', in: 99, tight: null, pad: false };
  const wait = (next.from - mine.s - brake(mine.v, next.speed).long) / Math.max(HANG, mine.v) - CAREFUL; return wait > 0 ? { want: 'over', in: wait, tight: next.index, pad: false } : { want: 'up', in: (next.to - mine.s) / Math.max(HANG, mine.v), tight: next.index, pad: false };
}

const say = (state, type, more) => state.events.push({ type, ...more });
function link(state, k, how, more) { const one = state.flyers[k]; one.links = Math.min(CHAIN, one.links + 1); const { run } = state; if (!k) { run.n += 1; run.left = FUSE; one.longest = Math.max(one.longest, run.n); } say(state, 'link', { car: k, how, links: one.links, run: k ? 0 : run.n, points: k ? 0 : POINTS, ...more }); if (!k && run.n >= CHAIN) bank(state); }
function bank(state) { const { run } = state; if (!run.n) return; const points = POINTS * run.n * run.n; state.score += points; say(state, 'bank', { car: 0, run: run.n, points }); run.n = run.left = 0; }
function broken(state, k) { const one = state.flyers[k]; if (one.links) say(state, 'broken', { car: k, links: one.links, run: k ? 0 : state.run.n }); one.links = 0; one.hop = null; if (!k) state.run.n = state.run.left = 0; }
// Room left on every side between the aircraft and the frame, m: below nothing it touches.
export function room(gate, u, w, time) { const at = gateAt(gate, time), du = Math.abs(u - at.u), dw = Math.abs(w - at.w); return (gate.r ? gate.r - Math.hypot(du, dw) : Math.min(gate.wide - du, gate.kind === 'shelf' ? 9 : gate.high - dw)) - BODY; }

function lose(state, k, why) { // it is carried back to the gate; that costs seconds, never the race
  const one = state.flyers[k]; one.out = { why, left: OUT[why], from: one.s }; one.lost += 1; one[why === 'miss' ? 'misses' : 'crashes'] += 1; broken(state, k); say(state, why, { car: k, gate: one.gate, speed: one.v });
}
function bump(state, k, strength, side) { const one = state.flyers[k]; if (one.bumped < 0.3) return; one.bumped = 0; one.knocks += 1; broken(state, k); say(state, 'knock', { car: k, strength: clamp(strength, 0, 1), side }); }

function gates(state, k, way) { // every gate passed in this step
  const one = state.flyers[k];
  while (one.gate < way.gates.length && one.s >= way.gates[one.gate].s && !one.out) {
    const gate = way.gates[one.gate], at = gateAt(gate, state.time); if (gate.kind === 'line') { one.gate += 1; return; }
    const clear = room(gate, one.u, one.w, state.time), side = Math.sign(one.u - at.u) || 1, touch = clear < 0, wide = clear < -(BODY + RIM);
    if (touch && gate.solid && (gate.kind === 'shelf' || (Math.abs(one.u) < SCREEN.half && one.w < SCREEN.high))) {
      if (one.v > HARD) { lose(state, k, 'crash'); return; }
      if (one.bumped > 0.3 && ++one.tries >= STUCK) { lose(state, k, 'miss'); return; } bump(state, k, one.v / HARD, side); one.auto = Math.max(one.auto, GUARD.bump); one.s = gate.s - 0.02; one.v = -0.3 * one.v; const slip = clamp(-clear * 5, 1.5, 6); if (gate.kind === 'shelf' || Math.abs(one.u - at.u) > gate.wide - BODY) one.du = -side * slip; if (gate.kind !== 'shelf' && Math.abs(one.w - at.w) > gate.high - BODY) one.dw = -Math.sign(one.w - at.w) * slip; return;
    }
    if (wide) { lose(state, k, 'miss'); return; }
    if (touch) { bump(state, k, one.v / 34, side); one.v *= CLIP; one.dizzy = 0.35; one.sway = 0; one.du = -side * 5; } else {
      say(state, 'gate', { car: k, gate: gate.index, clear, tight: gate.tight, share: clamp(1 - clear / ((gate.r ?? gate.wide) - BODY), 0, 1) });
      const tight = way.tights.find((each) => each.first === gate.index); if (tight && one.up && one.held < LATE && one.tilt < 0.4 && !one.lost) link(state, k, 'late', { held: one.held }); else if (!gate.tight && clear < CLOSE.clear && one.v > CLOSE.speed) link(state, k, 'close', { clear, side });
    }
    one.gate += 1; one.tries = one.lost = 0;
  }
}
// Walls of the two shafts, and the ground.
function walls(state, k, way, bends, was) {
  const one = state.flyers[k], shaft = way.shafts.find((each) => one.s > each.from && one.s < each.to);
  if (shaft) {
    const most = shaft.half - BODY; if (Math.abs(one.u) > most) { const into = one.du * Math.sign(one.u); one.u = Math.sign(one.u) * most; if (into > 5) bump(state, k, into / 12, Math.sign(one.u)); one.du = Math.min(0, one.du * Math.sign(one.u)) * Math.sign(one.u); one.v *= 1 - 0.8 * STEP; }
    if (one.w < -shaft.deep) { one.w = -shaft.deep; one.dw = Math.max(one.dw, 2.5); if (one.v > WALL.crash) { lose(state, k, 'crash'); return; } if (one.v > WALL.bump) { bump(state, k, one.v / WALL.crash, 0); one.v *= WALL.left; one.dizzy = 0.5; } } if (one.w > shaft.deep) { one.w = shaft.deep; one.dw = Math.min(one.dw, 0); }
  }
  if (Math.cos(bends.pitch) > 0.5 && one.dw <= 0) { const over = bends.z + one.w * Math.cos(bends.pitch) - bends.floor; if (over < FLOOR) { one.w += (FLOOR - over) / Math.cos(bends.pitch); one.dw = 4 + 0.3 * Math.max(0, -was); if (one.scraped > 0.6) { one.scraped = 0; one.knocks += 1; one.v *= 0.8; broken(state, k); say(state, 'scrape', { car: k, speed: one.v }); } } }
}

// Who flies in whose slipstream, and the air between two that come close. The visitor feels the three others; they feel only each other.
function others(state) {
  const { flyers } = state;
  flyers.forEach((one, k) => {
    let pull = false; flyers.forEach((other, j) => {
      if (j === k || (k && !j) || one.out || other.out || !other.off || !one.off) return; const ds = other.s - one.s, du = other.u - one.u, dw = other.w - one.w;
      if (ds > DRAFT.near && ds < DRAFT.far && Math.abs(du) < DRAFT.wide && Math.abs(dw) < DRAFT.wide && one.tilt > 0.6 && other.tilt > 0.6) pull = true;
      if (Math.abs(ds) < 1.9 && Math.abs(dw) < 1.1 && Math.abs(du) < 1.2) { one.sway -= (du > 0 || (du === 0 && k < j) ? 1 : -1) * 7 * (1.2 - Math.abs(du)); if (!k && one.bumped > 0.8 && Math.abs(du) < 0.9) { one.bumped = 0.35; say(state, 'touch', { car: j, side: Math.sign(du) || 1 }); } }
    });
    one.draft = clamp(one.draft + (pull ? 2.2 : -1.6) * STEP, 0, 1);
  });
}

export function step(state, input) {
  const way = road(), { flyers } = state, [mine] = flyers, running = !state.done; state.events.length = 0; state.tick += 1; const time = state.tick * STEP; if (running) state.time = time; if (state.tick === 1) say(state, 'go'); others(state);
  const before = flyers.map((one) => one.s);
  flyers.forEach((one, k) => {
    const wish = one.finish !== null ? { x: clamp((one.u - BERTHS[k][0]) / 3, -1, 1), y: clamp((BERTHS[k][1] - one.w) / 3, -1, 1), up: one.s > way.finish + BERTHS[k][2] } : k ? pilot(one, state, { ...RIVALS[k - 1], ...state.days[k - 1] }, state.seed + 101 * k) : input, // behind the line they stand up by themselves and hang there side by side
      pressed = !!wish?.up;
    if (pressed) { one.held = one.up ? one.held + STEP : STEP; } else { if (one.held > 0) { const last = way.tights.find((each) => one.s > each.from && one.s < each.to + 8); if (last && one.s - last.to >= EARLY[0] && one.s - last.to <= EARLY[1]) one.hop = last.index; one.let = 0; } one.held = 0; one.let += STEP; }
    one.scraped += STEP; one.bumped += STEP; one.auto = Math.max(0, one.auto - STEP); one.dizzy = Math.max(0, one.dizzy - STEP);
    if (one.out) { hand(one, null); one.v *= Math.exp(-STEP / 0.25); one.tilt = clamp(one.tilt - STEP / 0.5, 0, 1); one.out.left -= STEP; const gate = way.gates[one.gate], at = gateAt(gate, time), near = gate.kind === 'shelf' ? 2 : BACK, over = one.lost >= 2, to = over ? gate.s + 0.5 : Math.max(0, Math.min(one.out.from, gate.s - near));
      if (k && one.out.left < HOME) { const { out } = one; out.at ??= { s: one.s, u: one.u, w: one.w }; const t = clamp(1 - out.left / HOME, 0, 1), way_ = t * t * (3 - 2 * t); one.s = mix(out.at.s, to, way_); one.u = mix(out.at.u, at.u, way_); one.w = mix(out.at.w, gate.kind === 'shelf' ? 0 : at.w, way_); } // (the others are seen from outside: they come back through the air)
      if (one.out.left > 0) return; one.s = to; if (over) { one.gate += 1; one.lost = 0; } Object.assign(one, { u: at.u, w: gate.kind === 'shelf' ? 0 : at.w, v: HANG / 2, du: 0, dw: 0, tilt: 0, bank: 0, out: null, auto: GUARD.back, tries: 0 }); say(state, 'back', { car: k, gate: one.gate }); return; }
    hand(one, wish); if (!one.off) { if (!pressed) return; one.off = true; say(state, 'lift', { car: k }); }
    const pad = one.gate === 0, asked = one.up; if (pad && one.s < way.gates[0].s - 0.5) one.up = true; else if (one.auto > 0) one.up = true; // the first press takes it through the ring; the autopilot helps after a mishap
    const was = one.dw, bends = fly(one, way, { seed: state.seed + 31 * k, pace: k ? state.days[k - 1].pace * (one.s > way.finish * TIRED.from ? RIVALS[k - 1].tires : 1) : 1, power: one.dizzy > 0 ? 0.55 : 1, stop: one.finish !== null }); one.up = asked;
    if (Math.sin(bends.pitch) > 0.6 && one.tilt > 0.5 && one.v < 2 && !one.auto) { one.auto = GUARD.stall; say(state, 'stall', { car: k }); }
    walls(state, k, way, bends, was); if (!one.out) gates(state, k, way);
    if (one.hop !== null && one.s > way.tights[one.hop].to + 6) { one.hop = null; link(state, k, 'early'); }
    if (one.finish === null && one.s >= way.finish) { one.finish = time; say(state, 'finish', { car: k, place: flyers.filter((each) => each.finish !== null).length }); }
  });
  if (running) {
    const was = mine.place; flyers.map((_, k) => k).sort((a, b) => (flyers[a].finish ?? 1e9) - (flyers[b].finish ?? 1e9) || flyers[b].s - flyers[a].s || a - b).forEach((k, n) => { flyers[k].place = n + 1; });
    if (mine.place !== was && time > 3) { say(state, 'place', { place: mine.place, up: mine.place < was }); const passed = flyers.findIndex((one, k) => k && before[k] >= before[0] && one.s < mine.s); if (mine.place < was && mine.draft > 0.4 && passed > 0) link(state, 0, 'slip', { from: passed }); }
    if (state.run.n && (state.run.left -= STEP) <= 0) bank(state);
    for (const one of flyers) one.gap = one.s - mine.s; state.share = clamp(mine.s / way.finish, 0, 1); state.next = ahead(state); state.cue = coach(state);
    if (mine.finish !== null || time > TIME_MOST) { bank(state); state.done = true; state.ended = mine.finish !== null ? 'finished' : 'late'; if (mine.finish !== null) state.score += PLACES[mine.place - 1] + Math.round(Math.max(0, PAR - mine.finish) * SECOND); }
  }
}

// ok: first or second. Nobody has to wait for the others: the race is over when the visitor is through.
export function result(state) {
  if (!state.done) return null; const [mine] = state.flyers, finished = state.ended === 'finished';
  return { ok: finished && mine.place <= 2, won: finished && mine.place === 1, finished, ended: state.ended, place: mine.place, time: state.time, knocks: mine.knocks, misses: mine.misses, crashes: mine.crashes, chain: mine.longest, order: [...state.flyers].sort((a, b) => a.place - b.place).map((one) => one.name), score: Math.round(state.score) };
}

// ---- for the picture ----
// Where aircraft k is and how it lies: its middle; heading, rad; nose, rad over level (90 degrees upright, down in the dive); bank, rad about its own long axis, plus: left side down.
export function pose(state, k = 0) {
  const one = state.flyers[k], at = placeAt(road(), one.s, one.u, one.w), over = Math.sin(one.tilt * Math.PI / 2), fast = Math.max(6, Math.abs(one.v));
  const flat = Math.max(-1.2, Math.min(at.pitch, 0.9)) + clamp(one.dw / fast, -0.5, 0.5) * 0.8, nose = mix(Math.PI / 2 - 0.02 * clamp(one.v - 2, -4, 8), flat, one.tilt);
  return { x: at.x, y: at.y, z: at.z, heading: at.heading + Math.atan2(one.du, fast + 6) * over, nose, bank: one.bank, pitch: at.pitch };
}

// ---- players ----
// What a pilot does who knows the course: steers for the middle of the next gate (a little wrong each time), against what will carry it away, and stands up and tips over
// at its own moment. It keeps nothing in mind from one step to the next, so a race can be copied and told again.
export function pilot(one, state, h, seed) {
  const way = road(), k = one.gate, gate = way.gates[Math.min(k, way.gates.length - 1)], v = Math.max(6, one.v), T = Math.max(0.1, (gate.s - one.s) / v), at = gateAt(gate, state.time + T), wide = (gate.r ?? gate.wide) - BODY, high = (gate.r ?? gate.high) - BODY;
  if (!one.off) return { x: 0, y: 0, up: state.time > (h.react ?? 0.3 + 0.12 * scatter(seed, 1)) };
  const angle = Math.PI * 2 * chance(seed + 5, k), miss = h.aim * (0.5 + 0.5 * scatter(seed + 3, k)), line = gate.kind === 'line', astray = h.wide?.[k] && !one.lost, bent = around(way, gate.s).turn, goalU = line ? clamp(one.u, -6, 6) : astray ? at.u - (Math.sign(bent) || 1) * (wide + 2 * BODY + WRONG.by) : at.u + miss * wide * Math.cos(angle), goalW = line ? 0 : at.w + miss * high * Math.sin(angle) * 0.7;
  const pull = Math.max(h.calm ?? 0.1, T * 0.72), bends = { ...state.flyers[0], pitch: placeAt(way, one.s).pitch, turn: 0, tip: 0 }; const here = around(way, one.s + v * 0.08); bends.turn = here.turn; bends.tip = here.tip; bends.pitch = here.pitch;
  const away = drift(one, bends), most = Math.max(2, grip(one.tilt, one.v)), needU = clamp((goalU - one.u) / pull, -most, most) - away.u * h.know, needW = clamp((goalW - one.w) / pull, -most, most) - away.w * h.know;
  const tight = way.tights.find((each) => one.s < each.to + (h.leave ?? 0) + (h.off?.[each.index] ?? 0)), steep = Math.sin(here.pitch) > 0.6;
  let up = k === 0; if (tight && k > 0) { const early = (h.early ?? 0) + (h.form ?? 0) * scatter(seed + 9, 1) * 2 + (h.at?.[tight.index] ?? 0) + (h.slip ?? 0) * (h.tires && one.s > way.finish * TIRED.from ? TIRED.slip : 1) * scatter(seed + 17, tight.index); up = one.s + brake(one.v, tight.speed).long + v * early >= tight.from || (one.up && one.s > tight.from - 45); } // once up, it stays up
  if (!up && h.dab !== false) { const bend = around(way, one.s + v * 0.25), pullOut = Math.max(Math.abs(bend.turn) * Math.cos(bend.pitch), Math.abs(bend.tip)); if (one.v > 24 && DRIFT * one.v * one.v * pullOut > 0.95 * most) up = true; }
  return { x: clamp(-needU / most, -1, 1), y: steep ? (Math.abs(needU) > 0.75 * most ? 0 : 1) : clamp(needW / most, -1, 1), up };
}
const around = (way, s) => { const i = Math.round(clamp(s, 0, way.length) / way.step); return { turn: way.turn[i], tip: way.tip[i], pitch: way.pitch[i] }; };

// A person: sees the picture `late` s late and allows for a part of that (`sees`), makes up its mind every `every` s, its thumb trembles; it aims beside the middle, forgets
// what a bend, a throw or a sinking will do, misjudges the moment for the button, and sometimes misses it. skill 0 to 1. keys: only the four arrow keys and the button.
export function bot(skill = 1, { keys = false, tune = {} } = {}) {
  const h = { late: mix(0.42, 0.18, skill), sees: mix(0.35, 0.95, skill), every: mix(0.2, 0.03, skill), calm: mix(0.42, 0.14, skill), early: mix(0.45, 0.03, skill), slip: mix(0.55, 0.07, skill), leave: mix(8, 0, skill), aim: mix(0.9, 0.35, skill), know: mix(0.1, 0.95, skill), shake: mix(0.34, 0.05, skill), forgets: mix(0.3, 0, Math.min(1, skill * 1.4)), react: mix(1.1, 0.25, skill), hold: 0.09, ...tune };
  const back = Math.round(h.late / STEP), every = Math.max(1, Math.round(h.every / STEP)), slow = (n, t) => { const i = Math.floor(t), u = t - i; return mix(scatter(n, i), scatter(n, i + 1), u * u * (3 - 2 * u)); };
  let seen = [], last = -1, down = false, since = 0, x = 0, y = 0;
  return (state) => {
    if (state.tick === 0 || state.tick < last) { seen = []; down = false; since = 0; x = y = 0; } last = state.tick; const [mine] = state.flyers; seen.push({ ...mine }); if (seen.length > back + 1) seen.shift();
    since += STEP; if (state.tick % every === 0) {
      const old = seen[0], T = (seen.length - 1) * STEP, guess = { ...old, s: old.s + old.v * T, u: old.u + old.du * T * h.sees, w: old.w + old.dw * T * h.sees, gate: mine.gate, off: mine.off, up: down }, seed = state.seed + 700, wish = pilot(guess, state, h, seed); let { up } = wish;
      const next = road().tights.find((each) => guess.s < each.to); if (up && next && mine.gate > 0 && guess.s < next.from + 4 && chance(seed + 23, next.index) < h.forgets) up = false; // it notices too late
      if (up !== down && since > h.hold) { down = up; since = 0; } x = clamp(wish.x + h.shake * slow(seed + 31, state.time / 0.35), -1, 1); y = clamp(wish.y + h.shake * slow(seed + 32, state.time / 0.35), -1, 1);
    }
    if (keys) { const key = (want, now) => (Math.abs(want) < 0.25 ? 0 : Math.sign(want) * now < Math.abs(want) ? Math.sign(want) : 0); return { keyX: key(x, mine.x), keyY: key(y, mine.y), up: down }; }
    return { x, y, up: down };
  };
}
export { thingAt };
