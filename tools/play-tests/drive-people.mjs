// Drivers for FULL THROTTLE (play/20270119/drive-core.js): people with a reaction time, a rough idea of the corner's speed and fingers that only know on and off.
// They see what the picture shows (where the car is and how fast, the road ahead, cars near by), late; never the state's sums. The tests use them, and by itself
// this file prints how they do:   node tools/play-tests/drive-people.mjs [race | time | both] [seeds]
import { pathToFileURL } from 'node:url';
import * as core from '../../play/20270119/drive-core.js';
import { chance, clamp, mix, scatter, smooth } from '../../play/20270119/race-core.js';
import { CAR, HANDS, goAt, paceOf, pullAt, stopAt } from '../../play/20270119/drive-car.js';
import { HALF, headingAt, placeAt, read, road, thingAt, wrap } from '../../play/20270119/drive-track.js';

const { STEP } = core;
export const mean = (list, of = (x) => x) => list.reduce((sum, one) => sum + of(one), 0) / Math.max(1, list.length);
export const seeds = (n, from = 1) => Array.from({ length: n }, (_, k) => from + k);
// What a hand knows about its car: how much side pull an angle of the wheel gives, as shares of the most the wheel is turned at that speed and of the most the tyres hold. It climbs quickly and then flattens, the more so the faster one goes.
const bow = (v) => 1 + 0.022 * v, pulls = (ask, v) => 1 - (1 - clamp(ask, 0, 1)) ** bow(v), angleFor = (share, v) => 1 - (1 - clamp(share, 0, 1)) ** (1 / bow(v));
// How far the pedal may go down when the tyres have `left` of their grip beside the turning: he has learned what this motor does to them.
const bears = (left, v) => 0.03 + 0.80 * left * (goAt(0) * 1.0) / Math.min(CAR.torque / 0.23, CAR.power / v) * CAR.mass;
const slow = (seed, t) => { const k = Math.floor(t), u = smooth(t - k); return mix(scatter(seed, k), scatter(seed, k + 1), u); }; // wandering, not trembling

// react: s until what is seen moves the hand; feel: how well he knows meanwhile what his own hands are doing to the car (0 to 1). line: 0 follows the middle of the road, 1 the driving line.
// ahead: s in which he wants to be back in his place; bends: how far off he judges how tight a corner is. nerve: share of the corner speed he goes for; guess: how far off that is,
// from corner to corner; foot: how hard he dares to brake. wander: m his aim drifts. keys: arrow keys, or else a thumb or a stick that trembles; pedals: he can press them halfway.
// notch: how well he doses with short presses, a share of the way the wheel is turned at that speed; holds: s, the shortest press. sees: m at which he goes round a car in front; traffic: he lifts behind one he cannot pass; patient: he waits with it until the road is straight. dare: how much of the motor he dares to use with a key.
export const person = ({ react = 0.25, feel = 0.7, line = 0.5, ahead = 0.7, bends = 0.1, nerve = 0.8, guess = 0.06, foot = 0.6, wander = 0.6, keys = true, pedals = false, notch = 0.22, holds = 0.07, tremble = 0.05, sees = 12, traffic = true, patient = false, rest = 0.3, dare = 1 } = {}) => (seed = 1) => {
  const way = road(), past = [], late = Math.round(react / STEP), edge = HALF - 0.8; let key = 0, since = 0, hand = 0, braking = false, gas = false, eased = 0, presses = false, tapped = 0, spun = 0, round = false; const starts = 0.12 + rest * chance(seed, 3);
  return (state) => {
    const car = state.cars[0]; past.push([car.heading, car.speed, car.side, car.s, car.across, car.turn, car.asks, car.lock, car.slide]); if (past.length > late + 1) past.shift(); if (state.time < starts) return {};
    const [heading, speed, side, s, across, turn, asked, lock, slide] = past[0], v = Math.max(3, speed), angle = heading - headingAt(way, s), most = pullAt(v), S = s + v * react, corner = Math.floor(s / way.length + 1) * 100 + thingAt(way, S + v * 0.1).index;
    // ---- where the car will be when his hands move: what he saw, and what his hands have done since. more: how much more it turns than they say (a slide, a foot on the brake), he takes that back
    const bold = HANDS.bold, gives = (ask) => -Math.sign(ask) * pulls(Math.abs(ask) * bold, v) * most, more = clamp(v * turn - gives(asked), -0.4 * most, 0.4 * most) * feel;
    let ang = angle, there = across, by = s; for (let i = 0; i < past.length - 1; i += 4) { ang += (mix(turn, (gives(past[i][6]) + more) / v, feel) - v * read(way, way.bend, by)) * STEP * 4; there += (v * Math.sin(ang) + side) * STEP * 4; by += v * STEP * 4; } const going = v * Math.sin(ang) + side;
    // ---- where he wants to be, and round whom
    let low = -edge, high = edge, aside = null, held = 99; for (const other of state.cars.slice(1)) {
      const d = other.s - s - (v - other.speed) * react, y = other.across - there; if (other.ghost > 0 || d < -4.4 || d > sees) continue;
      if (d < 4.8) { if (y > 0) high = Math.min(high, other.across - 2.2); else low = Math.max(low, other.across + 2.2); } else if (Math.abs(y) < 1.9) { const side = Math.abs(y) > 1 ? -Math.sign(y) : Math.abs(other.across) > 0.8 ? -Math.sign(other.across) : read(way, way.line, S + 20) > other.across ? 1 : -1; if (!patient || Math.max(...[0, 0.5, 1].map((t) => Math.abs(read(way, way.bend, S + v * t)))) < 0.014 || v < 16) aside = other.across + side * 2.4; else held = Math.min(held, other.speed + (d - 7) * 0.8); if (d < 5.5 + Math.max(0, v - other.speed) * 0.7 + Math.max(0, v - other.speed) ** 2 / 24) held = Math.min(held, other.speed + (d - 5) * 1.2); }
    }
    const fence = (y) => (low > high ? (low + high) / 2 : clamp(y, low, high)), place = (at) => fence((aside ?? read(way, way.line, at) * line) + slow(seed + 5, state.time / 1.3) * wander), at = S + v * 0.06, goal = place(at), shift = aside === null && low < high ? (place(at + 2) - goal) / 2 * v : 0;
    // ---- the hands: turned as the road (or his line) bends, and so that he is back where he wants to be in `ahead` seconds
    const bend = mix(read(way, way.bend, at), read(way, way.lineBend, at), line) * (1 + bends * scatter(seed + 77, corner)), pull = v * v * bend - more + 2 * (clamp(goal - there, -0.25 * v * ahead, 0.25 * v * ahead) - (going - shift) * ahead) / ahead / ahead, share = clamp(-pull / most, -1, 1), tail = Math.sign(slide) * Math.max(0, Math.abs(slide) - 0.10), need = clamp(Math.sign(share) * angleFor(Math.min(0.97, Math.abs(share)), v) / bold - (feel > 0.5 ? 3 * feel * tail : 0), -1, 1); // plus: to the right (tail: when it comes round, whoever knows how steers after it)
    // ---- how fast: he remembers about how fast the next corner goes, and is a little wrong about it each time
    const pace = paceOf(way, nerve, foot), off = (1 + guess * scatter(seed + 31, corner)) * (1 - 0.07 * smooth((Math.abs(there - read(way, way.line, S)) - 1.2) / 2) * line), // beside the line it goes slower
      soon = Math.max(3, v + (car.throttle * goAt(v) - car.brake * stopAt(v)) * react * feel); let too = -99; for (const d of [0.1, 0.3, 0.6]) too = Math.max(too, soon - read(way, pace, s + v * react + soon * d) * off - (d - 0.1) * 12 * foot); let hard = too; if (traffic) { too = Math.max(too, soon - held); hard = Math.max(hard, soon - held - 2.5); } // (behind a car he lifts, and brakes only when he comes up fast)
    if (braking ? hard < -0.2 : hard > 1.0) braking = !braking; gas = gas ? too < 0.6 : too < -0.1; if (feel > 0.4 && speed > 12 && (Math.abs(slide) > 0.16 || Math.abs(there + going * 0.4) > HALF + 0.2)) gas = false; // (a slide, or the grass is coming: he lifts)
    const out = { throttle: gas ? 1 : 0, brake: braking ? 1 : 0 };
    if (out.brake && lock > 0.35 && feel > 0.4 && state.time > eased + 0.2) eased = state.time; if (state.time < eased + 0.09) out.brake = 0; // (he hears and sees a standing wheel, and gives way for a moment)
    if (pedals) { const left = Math.sqrt(1 - Math.min(0.99, Math.max(Math.abs(share), Math.abs(v * turn) / most)) ** 2); out.throttle = clamp(0.62 - too * 0.8, 0, Math.min(1, bears(left, v))) * (1 - smooth((Math.abs(slide) - 0.09) / 0.12)); out.brake = clamp((too - 0.2) * 0.35, 0, 0.92 * (0.02 + 0.98 * left)) * (1 - 0.6 * lock); if (out.brake > 0.05) out.throttle = 0; } // (he feels how much the tyres have left beside the turning)
    else if (feel > 0.6 && out.throttle) { const left = Math.sqrt(1 - Math.min(0.99, Math.max(Math.abs(share), Math.abs(v * turn) / most)) ** 2), dares = dare * bears(left, v) * (1 - smooth((Math.abs(slide) - 0.06) / 0.10)); if (state.time > tapped) { const down = dares > 0.97 || car.throttle < dares; if (down !== presses) { presses = down; tapped = state.time + Math.max(holds, 0.05); } } out.throttle = presses ? 1 : 0; } // (a key has no half way: he taps it, so that the motor gives about what he dares)
    if (Math.abs(slide) > 0.9) { if (!round) spun++; round = true; } else if (Math.abs(slide) < 0.2) round = false; if (feel <= 0.6 && spun && Math.abs(asked) > 0.45 && v > 5) out.throttle = 0; // (whoever knows nothing of his foot learns it the first time the car goes round: not while it turns hard)
    // turned round: he stops first and then drives round gently, with the wheel hard over
    if (Math.cos(angle) < 0.35) { const off = Math.atan2(Math.sin(angle), Math.cos(angle)), rolls = Math.hypot(speed, side) > 4; out.brake = rolls ? 1 : 0; out.throttle = rolls ? 0 : pedals ? 0.3 : state.tick % 30 < 14 ? 1 : 0; since = 9; hand = rolls ? 0 : Math.sign(off); return keys ? { ...out, key: hand, soft: true } : { ...out, steer: hand, soft: !pedals }; }
    // ---- fingers
    since += STEP; if (keys) { const now = car.asks * Math.sign(need || 1), want = Math.abs(need); const wish = want < 0.035 ? 0 : key === Math.sign(need) ? (now < want + notch * 0.35 ? key : 0) : now < want - notch * 0.5 ? Math.sign(need) : 0; if (wish !== key && since > holds) { key = wish; since = 0; } return { ...out, key, soft: true }; }
    hand += (Math.sign(need) * Math.abs(need) ** (1 / HANDS.curve) + slow(seed + 9, state.time / 0.18) * tremble - hand) * (1 - Math.exp(-STEP / 0.06)); return { ...out, steer: clamp(hand, -1, 1), soft: !pedals };
  };
};
const NO = {};
// name: [player(seed), options, words]
export const PEOPLE = Object.freeze({
  nothing: [() => () => ({}), NO, 'does nothing'],
  full: [() => () => ({ throttle: 1 }), NO, 'holds full throttle, never steers'],
  clumsy: [person({ react: 0.42, feel: 0.3, line: 0, ahead: 1.5, bends: 0.26, nerve: 0.56, guess: 0.22, foot: 0.5, wander: 1.7, notch: 0.5, holds: 0.15, sees: 11, traffic: true, rest: 1.2 }), NO, 'never played before, arrow keys'],
  keysFirst: [person({ react: 0.32, feel: 0.45, line: 0, ahead: 1.25, bends: 0.18, nerve: 0.62, guess: 0.14, wander: 1.3, notch: 0.4, holds: 0.11, sees: 11, traffic: false, rest: 0.8 }), NO, 'beginner, arrow keys'],
  phoneFirst: [person({ react: 0.33, feel: 0.45, line: 0, ahead: 1.25, bends: 0.18, nerve: 0.62, guess: 0.14, wander: 1.4, keys: false, tremble: 0.16, sees: 11, traffic: false, rest: 0.8 }), NO, 'beginner, phone'],
  careful: [person({ react: 0.28, feel: 0.6, line: 0.4, ahead: 1.15, bends: 0.10, nerve: 0.56, guess: 0.06, foot: 0.45, wander: 0.7, notch: 0.3, holds: 0.09, sees: 18, patient: true }), NO, 'careful, keys, brakes early'],
  average: [person({ react: 0.25, feel: 0.7, line: 0.7, ahead: 1.1, bends: 0.08, nerve: 0.78, guess: 0.07, foot: 0.7, wander: 0.7, notch: 0.25, holds: 0.08, sees: 16 }), NO, 'average, keys'],
  phone: [person({ react: 0.25, feel: 0.7, line: 0.7, ahead: 1.1, bends: 0.08, nerve: 0.78, guess: 0.07, foot: 0.7, wander: 0.7, keys: false, tremble: 0.10, sees: 16 }), NO, 'average, phone, both thumbs'],
  good: [person({ react: 0.19, feel: 0.85, line: 1, ahead: 1.1, bends: 0.03, nerve: 0.94, guess: 0.025, foot: 0.92, wander: 0.25, notch: 0.16, holds: 0.05, sees: 24, patient: true, rest: 0.1 }), NO, 'good, keys'],
  master: [person({ react: 0.15, feel: 0.92, line: 1, ahead: 1.05, bends: 0.02, nerve: 0.93, guess: 0.015, foot: 0.94, wander: 0.15, notch: 0.1, holds: 0.03, sees: 18, patient: true, rest: 0.05 }), NO, 'very good, keys'],
  pad: [person({ react: 0.19, feel: 0.85, line: 1, ahead: 1.1, bends: 0.03, nerve: 0.90, guess: 0.025, foot: 0.86, wander: 0.25, keys: false, pedals: true, tremble: 0.03, sees: 24, patient: true, rest: 0.1 }), NO, 'good, gamepad'],
  best: [person({ react: 0.17, feel: 0.92, line: 1, ahead: 1.05, bends: 0.02, nerve: 0.96, guess: 0.015, foot: 0.94, wander: 0.15, keys: false, pedals: true, tremble: 0.02, sees: 26, patient: true, rest: 0.05 }), NO, 'very good, gamepad'],
});
// How often two cars change places for good: the new order has to stand for half a second. own: with the visitor, others: among the rivals. The start does not count (4 s).
export function changes() {
  const c = { own: 0, others: 0, see }; let order = null, next = null, since = 0;
  function see(state) {
    if (state.time < 4 || state.tick % 12) return; const now = state.order; if (!order) { order = [...now]; return; } if (now.join() === order.join()) { next = null; return; } if (next !== now.join()) { next = now.join(); since = state.time; return; } if (state.time - since < 0.5) return;
    for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) if (now.indexOf(order[i]) > now.indexOf(order[j])) { if (order[i] && order[j]) c.others++; else c.own++; } order = [...now]; next = null;
  }
  return c;
}
export function drive(who, { seed = 1, mode = 'race', options = {}, watch } = {}) {
  const [player, more] = typeof who === 'string' ? PEOPLE[who] : who, state = core.create({ seed, options: { ...more, mode, ...options } }), act = player(seed), got = {}, swaps = changes(); let grass = 0, early = false, first = null, passed = null, from = null, slide = 0, turns = 0, was = 0;
  while (!state.done) {
    const input = act(state); core.step(state, input); if (Math.abs(state.cars[0].across) > HALF + 0.75) grass += STEP; slide = Math.max(slide, Math.abs(state.cars[0].slide)); if (input.key !== undefined && input.key !== was) { was = input.key; if (was) turns++; }
    for (const e of state.events) { const name = e.type === 'skill' ? `+${e.skill}` : e.type; got[name] = (got[name] || 0) + 1; if (e.type === 'skill' && first === null) first = state.time; if (e.type === 'pass' && passed === null) { passed = state.time; early = state.runs[0].lap <= 1; } } swaps.see(state); watch?.(state, input);
  }
  return { ...core.result(state), got, grass, first, passed, early, own: swaps.own, others: swaps.others, slide, turns, seconds: state.time, state };
}
export function row(name, runs) {
  const n = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '-'), of = (type) => mean(runs, (r) => r.got[type] || 0), laps = runs.flatMap((r) => r.laps.slice(1)), places = runs.map((r) => (r.finished ? r.place ?? '' : 'x')).join('');
  return { who: name, finished: `${runs.filter((r) => r.finished).length}/${runs.length}`, places, lap: n(mean(laps), 2), best: n(Math.min(...runs.map((r) => r.best ?? Infinity)), 2), 'changes own': n(mean(runs, (r) => r.own)), 'others': n(mean(runs, (r) => r.others)), 'pass lap 1': `${runs.filter((r) => r.early).length}/${runs.length}`, overtakes: n(of('pass')), 'grass s': n(mean(runs, (r) => r.grass)), hits: n(of('hit')), walls: n(of('wall')), back: n(of('back')), 'first s': n(mean(runs, (r) => r.first ?? 99)), 'pass s': n(mean(runs, (r) => r.passed ?? 99)), slide: n(mean(runs, (r) => r.slide), 2), score: n(mean(runs, (r) => r.score), 0) };
}
export function print(rows) { const names = Object.keys(rows[0]), wide = names.map((name) => Math.max(name.length, ...rows.map((one) => String(one[name]).length))); for (const one of [Object.fromEntries(names.map((name) => [name, name])), ...rows]) console.log(names.map((name, i) => (i ? String(one[name]).padStart(wide[i]) : String(one[name]).padEnd(wide[i]))).join('  ')); }
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , what = 'both', count = 8] = process.argv; for (const mode of what === 'both' ? ['race', 'time'] : [what]) { console.log(mode); print(Object.keys(PEOPLE).map((name) => row(PEOPLE[name][2], seeds(+count).map((seed) => drive(name, { seed, mode }))))); }
}
export { wrap };
