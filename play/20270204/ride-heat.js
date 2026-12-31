// KEEP YOUR COOL (jacket): the body and the jacket. How warm the rider is, what the lever does about it, and how late it does it.
// The cooling side has the form of a real Peltier module (TEXTBOOK): the heat it pumps grows with the current and turns over at the most current, 2c - c^2; the
// current's own heat grows with its square and has to go out at the hot side as well; and the warmer the hot side is, the less it pumps. All the numbers are chosen for play
// (found by search, tools/play-tests/ride-search.mjs): no temperature, power or time here is one of the project's. The heating is a plain "warmer": nothing is said about it.
import { clamp, smooth, towards } from './race-core.js';
import { CLIMATES } from './ride-course.js';

export const COMFORT = 0.38;       // the body is between -1 (frozen) and 1 (boiling); up to here to either side it is comfortable
export const WORST = 1.15;         // and no further than this: nobody freezes or burns, one only gets slow
export const BODY_HOLDS = 0.04;    // 1/s: a body looks after itself a little (TEXTBOOK in kind)
export const PUMP = 0.73, WARM = 0.54; // of the body's scale in a second: the most the cold side takes away with a cool hot side; the most the warm air brings
export const BITE = 1.5;           // lever to current: lever ^ BITE, so that the middle of the lever is the useful part and its end is far too much
export const FADE = 1.3, LEAST = 0.12; // the hot side at which nothing would be pumped any more (the hot side is overheated at 1); a little always is
export const JOULE = 0.24, CARRY = 0.15; // 1/s, onto the hot side at full current: from the current itself, and from the heat that was pumped
export const LAG_AIR = 0.5, LAG_BODY = 1.2; // s, from the lever to the air in the hoses, and from there to the body: why one switches before the climate does
export const LEVER_FASTEST = 5;    // 1/s: from end to end in 0.4 s, however quick the finger is
export const HOT_SIDE = Object.freeze({ warn: 0.85, over: 0.6 }); // the hot side says that it is too much, and that it is well again
export const RESCUE = 0.8;         // and so much more of it at the ends of the scale, if it helps: warm air does the most for somebody who freezes. Without it nobody who is too late gets out of it again before the next climate
// A battery: full power for FRESH seconds. The hot side is blown out and the body brought most of the way back to the middle, whichever side it is on.
export const FRESH = 1.6, FRESH_BODY = 0.75, FRESH_HOT = 1.6; // s, 1/s, 1/s

export const newJacket = (air) => ({ body: 0.2, hot: air, lever: 0, air: 0, blow: 0, fresh: 0 }); // it is already warm when it starts, and nothing is on
export const pumped = (lever, hot) => { const c = Math.max(0, -lever) ** BITE; return PUMP * (2 * c - c * c) * Math.max(LEAST, 1 - Math.max(0, hot) / FADE); }; // what the cold side takes away in the end
// The lever (minus cold, plus warm) that takes away `want` of the body's scale in a second (minus: brings), or the most it can.
export function leverFor(want, hot = 0) { if (want <= 0) return clamp(-want / WARM, 0, 1); const share = clamp(want / (PUMP * Math.max(LEAST, 1 - Math.max(0, hot) / FADE)), 0, 1); return -((1 - Math.sqrt(1 - share)) ** (1 / BITE)); }

// dt seconds of it. one: { body, hot, lever, air, blow, fresh }; out: { load, air, shed } of the place (ride-course.js, climateAt).
export function warm(one, out, dt) {
  const { lever } = one, cool = pumped(lever, one.hot), c = Math.max(0, -lever) ** BITE, made = WARM * Math.max(0, lever) - cool;
  one.air += (made - one.air) * dt / LAG_AIR; one.blow += (one.air - one.blow) * dt / LAG_BODY;
  one.hot = clamp(one.hot + (JOULE * c * c + CARRY * cool / PUMP - out.shed * (one.hot - out.air)) * dt, -0.2, 1.2);
  one.body += (out.load + one.blow * (one.blow * one.body < 0 ? 1 + RESCUE * discomfort(one.body) : 1) - BODY_HOLDS * one.body) * dt;
  if (one.fresh > 0) { one.fresh = Math.max(0, one.fresh - dt); one.body *= 1 - FRESH_BODY * dt; one.hot += (Math.min(one.hot, out.air) - one.hot) * FRESH_HOT * dt; }
  one.body = clamp(one.body, -WORST, WORST);
}
export const moveLever = (one, wish, dt) => { if (Number.isFinite(wish)) one.lever = towards(one.lever, clamp(wish, -1, 1), LEVER_FASTEST * dt); };
// Where the body will be in `seconds` if nobody touches the lever and the climate stays: the faint second mark on the gauge.
export function soon(one, out, seconds = 2) { const next = { ...one, fresh: 0 }; for (let t = 0; t < seconds - 1e-9; t += 0.04) warm(next, out, 0.04); return next.body; }
export const discomfort = (body) => smooth((Math.abs(body) - COMFORT) / (1 - COMFORT)); // 0 comfortable .. 1 at the end of the scale

// What to say about the lever, and when it is enough: 'cold', 'warm' (that way with it), 'ease' (the hot side is too hot, less of it), or '' (nothing to say). For whom it has got too hot or too
// cold and whose lever does not bring him back by itself; before a change that was called out (one.called: 'cold' or 'warm'); and after a rescue, when the lever still stands far beyond what
// this climate needs and would carry him out on the other side. It never sends anybody the wrong way for what comes: with the next climate at hand that asks for the opposite it is quiet.
// Who rides well never hears any of it. note: { called, asked, side, leg, why, goal, entered }, kept between calls; goal: where the lever should stand for it, so that nobody has to guess how far. Tried out on simulated
// visitors who do what it says, late: tools/play-tests/ride-core.test.mjs.
export const HELP = Object.freeze({ out: 0.34, held: 0.20, near: 0.15, far: 0.30, back: 0.25, beyond: 0.12, there: 0.06, soon: 3.6, late: 1.6, first: 1.1 }); // (the last three: s before the next climate in which it does not show the way back any more, or the way out; s after the change in which it waits, too)
export function help(state, note) {
  const { lever, body, hot } = state.jacket, side = state.feels === 'hot' ? 1 : state.feels === 'cold' ? -1 : 0, holds = leverFor(state.outside.load, side > 0 ? hot : Math.min(hot, 0.4)), { next } = state; /* (less cold cools the hot side too) */ let ask = '', why = '', goal = holds;
  if (state.leg !== note.leg) { note.leg = state.leg; note.side = 0; note.entered = state.time; }
  if (side) {
    note.called = ''; note.side = side; const aim = clamp(holds - side * (Math.abs(body) > 0.7 ? HELP.far : HELP.near), state.overheated && side > 0 ? -0.3 : -0.8, 0.95); why = 'out'; goal = aim;
    if (side > 0 && lever < -0.85 && state.overheated) { ask = 'ease'; why = 'side'; goal = -0.6; } else if (side * state.soon > (note.asked ? HELP.held : HELP.out)) ask = side > 0 ? (lever > aim + 0.02 ? 'cold' : '') : lever < aim - 0.02 ? 'warm' : '';
  } else if (note.called) { goal = clamp(leverFor(CLIMATES[next?.name ?? (note.called === 'warm' ? 'blizzard' : 'volcano')].load * (next?.strength ?? 1), 0.3), -0.6, 0.6); if (note.called === 'warm' ? lever > goal - 0.1 : lever < goal + 0.1) note.called = ''; ask = note.called; why = 'next'; }
  if (!ask && side <= 0 && state.overheated && lever < (note.asked === 'ease' ? -0.55 : -0.7)) { ask = 'ease'; why = 'side'; goal = Math.max(holds, -0.5); } // (comfortable, and far more cold than it takes: that only heats the hot side)
  if (!ask && !side && note.side) { const beyond = note.side * (holds - lever); if (beyond <= HELP.there) note.side = 0; else if (beyond > (note.asked ? HELP.there : HELP.beyond) && -note.side * state.soon > HELP.back) { ask = note.side > 0 ? 'warm' : 'cold'; why = 'back'; } }
  if (next?.seen && ask === (next.hot ? 'warm' : 'cold') && Math.abs(body) < 0.8 && (why === 'back' ? next.time < HELP.soon : why === 'out' && next.time < HELP.late)) ask = '';
  if (ask && why === 'out' && state.time - note.entered < HELP.first && Math.abs(body) < 0.8) ask = ''; // (the air of the last climate still blows there: what it asks for is over in a moment)
  note.why = ask ? why : ''; note.goal = goal; return (note.asked = ask);
}
