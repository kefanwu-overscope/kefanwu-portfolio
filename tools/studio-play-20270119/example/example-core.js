// The example's rules: a ball on a column of air. Hold to blow; keep the ball in the band for five seconds before the time is up.
// No THREE, no DOM, no clock, no Math.random: every core is like this (BRIEF, "Files and engineering").
export const STEP = 1 / 120;
export const GRAVITY = 9; //        (chosen for play)
export const LIFT = 21; //          upward push at full air (chosen for play)
export const DRAG = 1.6; //         (chosen for play)
export const BAND = Object.freeze([0.55, 0.75]); // of the column's height (chosen for play)
export const HOLD_SECONDS = 5, MOST_SECONDS = 40; // (chosen for play)
export const POINTS = 100, EARLY = 20; // a second in the band; a second left at the end (chosen for play)

const random = (state) => { state.seed = Math.imul(state.seed ^ (state.seed >>> 15), 0x2c1b3c6d) + 0x297a2d39 | 0; return (state.seed >>> 0) / 4294967296; };

// options: power; endless: no time and no end (the free game)
export function create({ seed = 1, options = {} } = {}) {
  return { seed, power: options.power ?? 1, endless: !!options.endless, time: 0, height: 0, speed: 0, gust: 0, turn: 0, held: 0, best: 0, score: 0, events: [] };
}
export function step(state, input = {}) {
  const { events } = state; events.length = 0; // (this step's events; the frame hears them all, however many steps a frame takes)
  if (Math.floor(state.time * 2) !== Math.floor((state.time - STEP) * 2)) state.gust = (random(state) - 0.5) * 2.4;
  const push = (input.blow ? LIFT * state.power * (1 - 0.35 * state.height) : 0) - GRAVITY - DRAG * state.speed + state.gust;
  const before = state.held, high = state.height; state.speed += push * STEP; state.height += state.speed * STEP;
  if (state.height < 0) { state.height = 0; if (high > 0.02) events.push({ type: 'floor' }); state.speed = 0; } else if (state.height > 1) { state.height = 1; if (high < 1) events.push({ type: 'top' }); state.speed = Math.min(0, state.speed); }
  state.turn += (2 + state.speed * 3) * STEP;
  if (state.height >= BAND[0] && state.height <= BAND[1]) {
    state.held += STEP; state.score += POINTS * STEP; if (!before) events.push({ type: 'in' }); else if (Math.floor(state.held) > Math.floor(before)) events.push({ type: 'second', seconds: Math.floor(state.held) });
  } else { if (before) events.push({ type: 'out', held: before }); state.held = 0; }
  state.best = Math.max(state.best, state.held); state.time += STEP;
}
export function result(state) {
  if (state.endless) return null;
  if (state.held >= HOLD_SECONDS) return { ok: true, seconds: state.time, score: Math.round(state.score + EARLY * (MOST_SECONDS - state.time)) };
  if (state.time >= MOST_SECONDS) return { ok: false, seconds: state.time, score: Math.round(state.score) };
  return null;
}
export function bot(skill = 1) {
  const middle = (BAND[0] + BAND[1]) / 2;
  return (state) => ({ blow: state.height + state.speed * 0.16 * skill < middle });
}
