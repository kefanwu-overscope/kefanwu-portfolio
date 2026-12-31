// Drives a play's rules (its core) at their own fixed step, whatever the screen's rate, and gives the numbers to draw
// between two steps. No THREE, no DOM, no clock: tools/play-tests/shell.test.mjs runs it as it is.
//
// core     { STEP, create({ seed, options }), step(state, input), result(state), bot(skill) }
// events   what a step put into state.events, gathered over all steps of a frame until it is taken: runner.take()
// view     (state) => a flat list of the numbers that are drawn. The runner keeps the last two and hands out what lies between,
//          so the state itself is never copied. Without it, draw from runner.state.
// angles   places in that list that are angles (radians): they turn the short way round
// runOn    keep stepping after the result is in (a car that rolls out)
export const MOST_SECONDS = 0.1; // a frame longer than this is a hitch, not time to catch up with

const TURN = Math.PI * 2;
export function between(a, b, alpha, angle = false) {
  if (!angle) return a + (b - a) * alpha;
  let way = (b - a) % TURN;
  if (way > Math.PI) way -= TURN; else if (way < -Math.PI) way += TURN;
  return a + way * alpha;
}

export function createRunner({ core, seed = 1, options = {}, view = null, angles = [], runOn = false }) {
  const { STEP } = core, turning = new Set(angles);
  if (!(STEP > 0)) throw new Error('A core names its STEP in seconds.');
  let state, result, left, steps, late = 0, before = null, after = null, shown = null, told = 0, news = [];

  const write = (list) => {
    if (!view) return list;
    const from = view(state), n = from.length;
    if (!list || list.length !== n) list = new Float64Array(n);
    for (let i = 0; i < n; i++) list[i] = from[i];
    return list;
  };
  // A core either fills state.events anew in each step, or keeps the last few and numbers them (n, counting up): then each is heard once.
  function hear() {
    const { events } = state; if (!Array.isArray(events)) return;
    for (const one of events) { if (one.n !== undefined) { if (one.n <= told) continue; told = one.n; } if (news.length < 200) news.push(one); }
  }
  function reset(next = {}) {
    if (next.seed !== undefined) seed = next.seed;
    if (next.options !== undefined) options = next.options;
    state = core.create({ seed, options });
    result = core.result(state) || null; left = 0; steps = 0; told = 0; news = []; hear();
    cut();
  }
  // After a jump (a new shot, a respawn) nothing is drawn between the old place and the new one.
  function cut() { after = write(after); before = after ? Float64Array.from(after) : null; shown = after ? Float64Array.from(after) : null; }
  function one(input) {
    if (view) { const keep = before; before = after; after = keep; }
    core.step(state, input || {}); hear();
    if (view) { after = write(after); if (before?.length !== after.length) before = Float64Array.from(after); }
    steps++;
    if (!result) result = core.result(state) || null;
  }
  // read(state) is asked once for each step, so a press that is taken (button.hit()) counts in one step only.
  function advance(seconds, read = () => ({})) {
    if (seconds > MOST_SECONDS) { late += seconds - MOST_SECONDS; seconds = MOST_SECONDS; }
    if (result && !runOn) return 0;
    left += Math.max(0, seconds);
    let taken = 0;
    while (left >= STEP - 1e-9 && !(result && !runOn)) { one(read(state)); left -= STEP; taken++; }
    if (left < 0) left = 0;
    return taken;
  }
  reset();
  return {
    STEP, advance, reset, cut,
    // exactly n steps, by hand
    step(n = 1, read = () => ({})) { for (let i = 0; i < n && !(result && !runOn); i++) one(read(state)); left = 0; },
    get state() { return state; },
    get result() { return result; },
    get steps() { return steps; },
    take() { if (!news.length) return news; const list = news; news = []; return list; },
    get seconds() { return steps * STEP; },
    get seed() { return seed; },
    get late() { return late; },
    get alpha() { return result && !runOn ? 1 : Math.min(1, left / STEP); },
    // the numbers of view(state), between the last two steps
    get view() {
      if (!after) return null;
      if (shown.length !== after.length) shown = new Float64Array(after.length);
      const alpha = result && !runOn ? 1 : Math.min(1, left / STEP);
      for (let i = 0; i < after.length; i++) shown[i] = between(before[i], after[i], alpha, turning.has(i));
      return shown;
    },
  };
}
