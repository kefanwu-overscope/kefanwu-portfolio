// KEEP YOUR COOL (jacket): a player for tests, films and the start screen. It sees what a visitor sees (the road ahead as far as the climate lets one see, the next climate, the body, the
// hot side), late, and has two hands: one steers, one has the lever; moving the lever takes its eyes off the road for a moment.
import { STEP, chance, clamp, mix, scatter } from './race-core.js';
import { CLIMATES, PUSH, ROAD, SIDE, bendAt, climateAt, road } from './ride-course.js';
import { COMFORT, FADE, leverFor } from './ride-heat.js';

export const LEAD = 2.1; // s before a change that the lever should move (found by search, ride-search.mjs lead)
const AIMS = Array.from({ length: 27 }, (_, k) => (k - 13) * 0.3), HALF = 0.45, SPAN = 1.4; // m

// What the climate will do to the body round the moment `lead` s from now, over SPAN s, as somebody judges it who looks ahead.
function expects(way, state, s, speed, lead) { let sum = 0; for (let k = 0; k < 4; k++) sum += climateAt(way, Math.max(0, s + speed * (lead - 0.4 + SPAN * k / 4)), state.leg).load; return sum / 4; }
// Where the lever should stand now, for somebody who goes on as he does: a mark beside it for the first change, and what the player here aims at.
export function advice(state, { lead = LEAD, gain = 0.6, spare = 0.7, cap = 0.72 } = {}) {
  const way = road(state.seed), { body, hot } = state.jacket, want = expects(way, state, state.s, state.speed, lead) + gain * body; return Math.max(leverFor(want, hot), hot > spare ? -cap : -1);
}

// skill 0 to 1. style, for the simulated visitors: how the lever is used. 'plan' looks ahead; 'react' waits for the body to be too hot or too cold; a number leaves it there; a function (state, seen) => lever. keys: steers with the arrow keys.
export function bot(skill = 1, { style = 'plan', steers = true, keys = false, tune = {} } = {}) {
  const h = {
    late: mix(0.42, 0.2, skill), look: mix(0.4, 0.14, skill), hand: mix(0.22, 0.03, skill), margin: mix(0.25, 0.6, skill), far: mix(1.5, 2.6, skill), prize: mix(0.4, 1, skill), // steering
    eyes: mix(1.5, 0.6, skill), off: mix(0.5, 0.1, skill), lead: mix(0.2, LEAD, Math.min(1, 1.15 * skill)), gain: mix(0.9, 0.6, skill), spare: mix(0.95, 0.7, skill), busy: mix(0.3, 0.08, skill), push: 0.7, starts: mix(2.5, 0.8, skill), ...tune, // the lever
  };
  const steps = Math.max(1, Math.round(h.late / STEP)); let seen, last, aim, steer, looked, thought, n, wish, blind;
  const fresh = () => { seen = []; aim = 0; steer = 0; looked = thought = -9; n = 0; wish = null; blind = 0; };
  return (state) => {
    if (!seen || state.tick <= last || state.tick === 0) fresh(); last = state.tick;
    const way = road(state.seed), time = state.tick * STEP, { jacket } = state; seen.push([state.s, state.across, state.side, state.speed, jacket.body, jacket.hot]); if (seen.length > steps) seen.shift();
    const [s0, across0, side, speed, body, hot] = seen[0], s = s0 + speed * h.late, across = across0 + side * h.late * 0.8, out = {};
    if (steers && !state.down) {
      if (time - looked >= h.look && time >= blind) { looked = time; n += 1; aim = place(way, state, s, across, speed, body, h) + h.hand * 2.2 * scatter(state.seed + 31, n); }
      if (time >= blind) { const push = PUSH * bendAt(way, s) * speed ** 2, want = 2.6 * (aim - across) + push * Math.min(1, 0.5 + skill / 2); steer = clamp(-(want - 0.12 * (side - want)) / SIDE, -1, 1); }
      if (keys) { const off = aim - across - 0.16 * side; out.key = Math.abs(off) < 0.35 ? 0 : -Math.sign(off); }
      else out.steer = clamp(steer + h.hand * 0.5 * scatter(state.seed + 37, Math.floor(time / 0.25)), -1, 1);
    }
    if (typeof style === 'number') out.lever = style;
    else if (typeof style === 'function') out.lever = style(state, { s, speed, body, hot, time });
    else if (time > h.starts && time - thought >= h.eyes) {
      thought = time; const err = 1 + h.off * scatter(state.seed + 41, n); let next = wish ?? 0;
      if (style === 'plan') { const want = expects(way, state, s, speed, h.lead) + h.gain * body; next = Math.max(leverFor(want, hot) * err, hot > h.spare ? -0.72 : -1); }
      else if (style === 'react') { if (body > COMFORT * 0.8) next = -h.push * err; else if (body < -COMFORT * 0.8) next = h.push * err; else if (h.cue && state.next.index <= 2 && state.next.time < LEAD - 0.7) next = (state.next.hot ? -1 : 1) * h.push * err; }
      next = clamp(next, -1, 1); if (wish === null || Math.abs(next - wish) > 0.07) { wish = next; if (Math.abs(next - jacket.lever) > 0.15) blind = time + h.busy; }
    }
    if (wish !== null && typeof style === 'string') out.lever = wish;
    return out;
  };
}

// The place across the road to make for: away from what makes one fall, onto a ramp, by way of a battery.
function place(way, state, s, across, speed, body, h) {
  const v = Math.max(12, speed), end = s + Math.min(v * h.far, CLIMATES[way.legs[state.leg].name].sight), list = []; for (let i = state.at; i < way.things.length && way.things[i].s < end; i++) if (way.things[i].s + way.things[i].long > s - 1 && !state.taken.includes(i)) list.push(way.things[i]);
  let best = 0, least = Infinity;
  for (const a of AIMS) {
    const far = Math.abs(a - across), where = (t) => across + Math.sign(a - across) * Math.min(far, Math.max(0.3, t - 0.2) * 6.2); let cost = 0.1 * far + 0.03 * a * a;
    for (const one of list) {
      const t = Math.max(0, one.s - s) / v, at = where(t), near = 1 / (0.35 + t);
      if (one.kind === 'rock') { const room = Math.abs(at - one.across) - one.radius - HALF; if (room < h.margin) cost += (room < 0 ? 9 : 0) * near + 5 * (h.margin - room) * near; }
      else if (one.kind === 'ice') { const then = where((one.s + one.long - s) / v), low = one.from - 0.3, high = one.to + 0.3; if ((at > low && at < high) || (then > low && then < high)) cost += (one.s < s ? 6 : 1.2) * near; }
      else if (one.kind === 'crack') { const low = Math.min(one.from, one.to) - 0.7, high = Math.max(one.from, one.to) + 0.7, then = where(Math.max(0.1, (one.s + one.long - s) / v)); if ((at > low && at < high) || (then > low && then < high)) cost += 7 * near; }
      else if (one.kind === 'ramp') { const off = Math.abs(at - one.across); cost += off < one.half - 0.35 ? 0 : 3 * near + Math.min(4, off); }
      else if (one.kind === 'pass') { const off = Math.abs(where(Math.max(0, one.s - 20 - s) / v) - one.across); if (off > one.half - 0.8) cost += 4 * (off - one.half + 0.8) * near; }
      else if (one.kind === 'battery') { if (Math.abs(at - one.across) < 1) cost -= h.prize * (1 + 1.5 * Math.min(1, Math.abs(body))) * near; }
    }
    if (cost < least) { least = cost; best = a; }
  }
  return clamp(best, -ROAD + 0.6, ROAD - 0.6);
}
