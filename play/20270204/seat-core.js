// HOT SEAT: the rules. Cut the blank along its line, bend it in an order that goes, weld the hips, all against one clock. No picture, no DOM, no chance but the seed.
// How a sheet stands and what it meets: seat-fold.js. What is made: seat-parts.js. Every figure here is a play value; none is a setting, a measure or a result of the project (notes: tools/studio-play-20270119/seat.md).
import { PARTS, SEAM } from './seat-parts.js';
import { meets, places, seatOf } from './seat-fold.js';

export const STEP = 1 / 120;
export { PARTS, places, seatOf };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), hash = (n) => { let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };

// The levels: seconds given with each part, how fast its cut wants to be (mm a second), how fast the press closes (degrees a second), and between what its sheet springs back (a share of the angle; by the seed)
export const LEVELS = Object.freeze([
  { part: 'bracket', clock: 35, pace: 105, close: 44, spring: [0.035, 0.05] }, { part: 'channel', clock: 28, pace: 130, close: 50, spring: [0.05, 0.075] },
  { part: 'tray', clock: 32, pace: 150, close: 56, spring: [0.03, 0.09] }, { part: 'seat', clock: 46, pace: 190, close: 62, spring: [0.05, 0.10] }]);
// The cut. Shares of the wanted pace: outside the band it burns wide or does not go through
// near: as far beside the line the edge is clean; off: there the arc is lost. push: outward in a corner, with the square of the speed; pull: how strongly the hose draws the torch aside, now left, now right, mm a second (both by the part)
export const CUT = Object.freeze({ slow: 0.7, fast: 1.3, least: 0.36, most: 1.62, up: 0.75, down: 0.6, near: 4, off: 8, far: 15, push: [0.024, 0.021, 0.016, 0.0105], pull: [6, 9, 11, 13], hand: 0.07, soft: 22, hard: 60, cell: 4, thin: 0.34, back: 0.55, before: 14 });
const WORTH = Object.freeze({ 1: 1, 5: 0.7, 2: 0.4 }); // what a piece of the edge is worth: clean, ragged, burnt wide; not through or beside the line: nothing
export const WELD = Object.freeze({ pace: 9, near: 1.3, off: 2.6, far: 4.2, soft: 5, hard: 17, wander: 5.5, before: 3 });
// The press. Degrees
export const BEND = Object.freeze({ fit: 2.5, good: 1.6, perfect: 0.8, least: 4, reach: 0.20, away: 0.24, twin: 0.9, move: 0.22, most: 1.12, bang: 0.9, open: 0.8 });
export const COST = Object.freeze({ unbend: 5, more: 1, over: 3, wrong: 3, off: 1 });
export const GAIN = Object.freeze({ clean: 2, share: 0.95 }); // seconds for a cut that never left its line; a perfect bend gives as many as the chain is long (timesOf)
export const POINTS = Object.freeze({ cut: 400, perfect: 100, good: 60, fit: 30, part: 300, second: 15, weld: 300 });

/* ---------- the way of a cut: the outline, its corners as round as a hand goes ---------- */
const WAYS = new Map(), GRID = 2;
export function wayOf(part) {
  if (WAYS.has(part.key)) return WAYS.get(part.key);
  const raw = part.outline, n = raw.length, long = raw.map((p, i) => { const q = raw[(i + 1) % n]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), total = long.reduce((a, b) => a + b, 0), count = Math.round(total / GRID), points = [], turn = [];
  // begin in the middle of the longest straight piece
  let first = 0; long.forEach((l, i) => { if (l > long[first]) first = i; }); let i = first, left = long[first] / 2;
  const at = []; for (let k = 0; k < count; k++) { const p = raw[i], q = raw[(i + 1) % n], t = left / long[i]; at.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); left += total / count; while (left > long[i]) { left -= long[i]; i = (i + 1) % n; } }
  for (let k = 0; k < count; k++) { let x = 0, y = 0, w = 0; for (let j = -4; j <= 4; j++) { const p = at[(k + j + count) % count], f = 5 - Math.abs(j); x += p[0] * f; y += p[1] * f; w += f; } points.push([x / w, y / w]); }
  const head = points.map((p, k) => { const a = points[(k + count - 1) % count], b = points[(k + 1) % count]; return Math.atan2(b[1] - a[1], b[0] - a[0]); });
  for (let k = 0; k < count; k++) turn.push(Math.atan2(Math.sin(head[(k + 1) % count] - head[(k + count - 1) % count]), Math.cos(head[(k + 1) % count] - head[(k + count - 1) % count])) / 2 / GRID);
  let last = head[0]; for (let k = 0; k < count; k++) { last += Math.atan2(Math.sin(head[k] - last), Math.cos(head[k] - last)); head[k] = last; } // (runs on, so that nothing jumps where an angle does)
  const way = { points, head, turn, total: count * GRID, count, step: GRID }; WAYS.set(part.key, way); return way;
}
// Where the torch is: s along, d beside the way (to its right: outside the part)
export function placeOn(way, s, d = 0) {
  const k = clamp(s / way.step, 0, way.count - 1e-6), i = Math.floor(k), t = k - i, j = (i + 1) % way.count, round = Math.round((way.head[way.count - 1] - way.head[0]) / (2 * Math.PI)) * 2 * Math.PI, p = way.points[i], q = way.points[j], h = way.head[i] + ((j ? way.head[j] : way.head[0] + round) - way.head[i]) * t;
  return { x: p[0] + (q[0] - p[0]) * t + Math.sin(h) * d, y: p[1] + (q[1] - p[1]) * t - Math.cos(h) * d, heading: h };
}
const bendAt = (way, s) => way.turn[clamp(Math.floor(s / way.step), 0, way.count - 1)];

/* ---------- one job ---------- */
const newRun = (total, pace) => ({ s: 0, d: 0, w: 0, v: 0, on: false, held: 0, total, pace, cells: new Int8Array(Math.ceil(total / CUT.cell)), path: [], lost: null, thin: 0, thinFrom: 0, t: 0, slips: 0, lean: 0 });
function begin(state, level) {
  const { clock, pace, close, spring } = LEVELS[level], part = PARTS.find((one) => one.key === LEVELS[level].part);
  Object.assign(state, { level, part, clock: state.clock + clock, close, spring: spring[0] + (spring[1] - spring[0]) * hash(state.seed * 7 + level * 13), stage: 'cut', t: 0, run: newRun(wayOf(part).total, pace), amounts: {}, made: {}, face: 1, pick: 0, scars: 0, bends: 0, cutShare: 0, weldShare: null, worst: 0,
    tries: {}, press: { phase: 'open', t: 0, load: 0, side: 0, hit: null, undo: null }, slide: 0 });
  state.events.push({ type: 'part', level });
}
export function create({ seed = 1, options = {} } = {}) {
  const state = { seed, time: 0, clock: 0, score: 0, streak: 0, best: 0, events: [], log: [], over: null, lost: 0, won: 0 };
  begin(state, clamp(options.level | 0, 0, LEVELS.length - 1)); return state;
}
const pay = (state, seconds) => { state.clock = Math.max(0, state.clock - seconds); state.lost += seconds; };
export const timesOf = (state) => 1 + Math.min(2, Math.floor(state.streak / 3)); // three good things in a row: twice, six: three times
const win = (state, seconds) => { state.clock += seconds; state.won += seconds; };
const next = (state, stage) => { state.stage = stage; state.t = 0; state.events.push({ type: 'stage', stage }); };
export const lineOf = (state) => state.part.lines[state.pick];
export const isMade = (state, line) => state.made[line.kind] !== undefined;
export const left = (state) => state.part.lines.filter((line) => !isMade(state, line));
// how the lines stand now, for the picture and for what they meet: shares of the drawn angle, below 0 the wrong way
export function standing(state) {
  const all = { ...state.amounts }, { press } = state, line = lineOf(state);
  if (state.stage === 'bend' && line && !isMade(state, line) && press.phase !== 'open' && press.phase !== 'undo') { const sign = state.face * line.way, a = sign * press.load / line.bends[0].degrees; if (press.side === 1 && line.bends[1]) all[line.bends[1].name] = a; else all[line.bends[0].name] = a; if (press.side === 0) for (const b of line.ride) all[b.name] = sign > 0 ? clamp(a * 1.4, 0, 1) : 0; }
  if (press.phase === 'undo') for (const kind of press.undo.kinds) for (const b of kind) all[b.name] = (press.undo.from[b.name] || 0) * (1 - Math.min(1, state.t / BEND.open));
  return all;
}

/* ---------- the hand along a line: the cut and the seam ---------- */
// input: go (held: faster), steer -1 to 1 (to the right), pace (0 to 1: a hand that says it itself), reach (a pointer's own place beside the way, mm)
function follow(state, input, way, rule) {
  const run = state.run, { pace } = run, was = run.s; run.t += STEP;
  if (run.lost) { // the arc is out: the torch goes back to where the cut was last good and strikes again. That time is the price
    const { from, to } = run.lost; run.lost.t += STEP; const u = clamp(run.lost.t / CUT.back, 0, 1), e = u * u * (3 - 2 * u); run.s = from.s + (to.s - from.s) * e; run.d = from.d * (1 - e); run.w = run.lean = 0;
    if (u >= 1) { run.lost = null; run.v = pace * 0.7; run.t = 0; run.held = 0; while (run.path.length && run.path.at(-1)[0] >= run.s) run.path.pop(); state.events.push({ type: 'pierce', again: true }); } return false;
  }
  if (!run.on) { if (input.go || input.pace > 0) { run.on = true; run.v = pace * 0.7; state.events.push({ type: 'pierce' }); } else return false; }
  const wish = input.pace > 0 ? CUT.least + (CUT.most - CUT.least) * clamp(input.pace, 0, 1) : input.go ? CUT.most : CUT.least; run.v += (wish * pace - run.v) * STEP / (input.go || input.pace > 0 ? CUT.up : CUT.down);
  const steer = clamp(input.steer || 0, -1, 1); run.held = steer ? run.held + STEP : 0; const reach = Math.abs(steer) * (rule.soft + (rule.hard - rule.soft) * clamp((run.held - 0.10) / 0.25, 0, 1));
  const pull = (rule.pull ? rule.pull[state.level] : rule.wander) * Math.sin(run.t * 1.7 + 6 * hash(state.seed + 5 + state.level)) * (0.6 + 0.4 * Math.sin(run.t * 4.1 + 2)) * Math.min(1, run.t / 1.2); // (nothing holds the torch still by itself: the hose draws at it, the hand at the seam is not quite calm)
  const ds = run.v * STEP, aside = pull + (way ? bendAt(way, run.s) * run.v * run.v * CUT.push[state.level] : 0), far = input.reach === undefined || input.reach === null; run.lean = far ? 0 : run.lean + (aside - run.lean * 0.2) * STEP;
  const toward = far ? Math.sign(steer) * reach : clamp((input.reach + run.lean - run.d) * 9, -rule.hard, rule.hard); run.w += (toward - run.w) * STEP / CUT.hand; // (a mouse says where the torch is to be: what draws at the torch then moves that place)
  run.d = clamp(run.d + (run.w + (far ? aside : 0)) * STEP, -rule.far, rule.far); run.s = Math.min(run.total, run.s + ds);
  // what the hand leaves behind it: 1 good, 2 burnt wide, 3 not through, 4 beside the line, 5 ragged
  const share = run.v / pace, off = Math.abs(run.d), what = off > rule.off ? 4 : share > CUT.fast ? 3 : share < CUT.slow && run.t > 0.8 ? 2 : off > rule.near ? 5 : 1, cell = Math.floor(run.s / CUT.cell);
  for (let i = Math.floor(was / CUT.cell); i <= Math.min(cell, run.cells.length - 1); i++) if (!run.cells[i] || (WORTH[what] || 0) < (WORTH[run.cells[i]] || 0)) run.cells[i] = what;
  run.thin = what === 3 ? (run.thin || 0) + STEP : 0; if (what === 3 && !run.thinFrom) run.thinFrom = was; else if (what !== 3) run.thinFrom = 0;
  if (what === 4 || run.thin > CUT.thin) { const to = Math.max(0, what === 4 ? run.s - rule.before : run.thinFrom - 2); for (let i = Math.floor(to / CUT.cell); i < run.cells.length; i++) run.cells[i] = what === 4 && i <= cell ? 4 : 0; run.slips++; /* (beside the line leaves its mark; what was not through is cut again) */ run.lost = { t: 0, from: { s: run.s, d: run.d }, to: { s: to } }; run.thin = run.thinFrom = 0; state.streak = 0; state.lost += CUT.back; if (what === 4) pay(state, COST.off); state.events.push({ type: what === 4 ? 'off' : 'bridge', side: Math.sign(run.d), cost: COST.off }); return false; }
  run.what = what; if (!run.path.length || run.s - run.path.at(-1)[0] >= 3 || run.s >= run.total) run.path.push([run.s, run.d, what]);
  return run.s >= run.total;
}
const cells = (run) => run.cells.reduce((n, c) => n + (WORTH[c] || 0), 0) / run.cells.length;

/* ---------- the press ---------- */
const fail = (state, type, seconds, kinds, more = {}) => { state.scars++; state.streak = 0; const cost = seconds + COST.more * (state.scars - 1); pay(state, cost); state.events.push({ type, cost, ...more }); state.press.undo = { kinds, from: null, why: type }; };
// Whose bending has to be taken back so that this line goes: the newest of them that alone frees it, else the one that is in the way
function blame(state, line, bend, hit) {
  const made = state.part.lines.filter((one) => isMade(state, one)).sort((a, b) => state.made[b.kind].n - state.made[a.kind].n), names = (one) => [...one.bends, ...one.ride].map((b) => b.name);
  for (const one of made) { const amounts = { ...state.amounts }; for (const n of names(one)) delete amounts[n]; if (!meets(state.part, amounts, bend, state.face)) return one; }
  const up = new Set(); for (const panel of [hit.panel, hit.other]) { let b = state.part.bends.find((x) => x.name === panel); while (b) { up.add(b.name); b = state.part.bends.find((x) => x.name === b.of); } }
  return made.find((one) => names(one).some((n) => up.has(n))) || made[0] || null;
}
function pressing(state, input) {
  const { press, part } = state, line = lineOf(state), bend = line?.bends[press.side], deg = line?.bends[0].degrees; state.slide = Math.max(0, state.slide - STEP);
  switch (press.phase) {
    case 'open': {
      const free = left(state); if (!free.length) return next(state, part.key === 'seat' ? 'weld' : 'check');
      if (isMade(state, line)) { state.pick = part.lines.indexOf(free[0]); state.slide = BEND.move; }
      if (input.pick !== undefined && input.pick !== null) { const i = typeof input.pick === 'number' ? input.pick : part.lines.findIndex((one) => one.kind === input.pick); if (part.lines[i] && !isMade(state, part.lines[i]) && i !== state.pick) { state.pick = i; state.slide = BEND.move; state.events.push({ type: 'pick' }); } }
      if (input.turn && free.length > 1) { let i = state.pick; do i = (i + input.turn + part.lines.length) % part.lines.length; while (isMade(state, part.lines[i])); state.pick = i; state.slide = BEND.move; state.events.push({ type: 'pick' }); }
      if (input.flip) { state.face = -state.face; state.slide = BEND.move; state.events.push({ type: 'flip' }); }
      if (input.press && state.slide <= 0) {
        const now = lineOf(state), first = now.bends[0], from = Math.abs(state.amounts[first.name] || 0); if (from && state.face !== now.way) { state.face = now.way; state.slide = BEND.move; return undefined; } // (a line begun one way goes on that way)
        press.phase = 'down'; press.side = 0; press.load = from * first.degrees; press.start = press.load; state.t = 0; const rides = state.face === now.way ? Object.fromEntries(now.ride.map((b) => [b.name, 1])) : {};
        press.hit = meets(part, { ...state.amounts, ...rides }, first, state.face, { from }); if (press.hit) press.blame = blame(state, now, first, press.hit); state.events.push({ type: 'down' });
      }
      return undefined;
    }
    case 'down': { // the punch comes to the sheet; then it bends as long as one holds
      if (state.t < BEND.reach) { if (!input.press) { press.phase = 'back'; press.idle = true; state.t = 0; } return undefined; }
      if (press.t === 0) state.events.push({ type: 'touch' }); press.t += STEP; press.load += state.close * STEP;
      if (press.hit && press.load >= Math.abs(press.hit.amount) * deg) { press.load = Math.abs(press.hit.amount) * deg; press.phase = 'bang'; state.t = 0; state.events.push({ type: 'clash', what: press.hit.what, panel: press.hit.panel, line: press.blame?.kind }); return undefined; }
      const stop = (state.tries[line.kind] || 0) >= (state.level ? 2 : 1); // (once too far on the first part, twice on the others: the machine's stop is set)
      if (!input.press || press.load >= (stop ? deg / (1 - state.spring) + 1.2 : deg * BEND.most)) { press.peak = press.load; press.phase = 'back'; press.idle = false; state.t = 0; state.events.push({ type: 'back' }); }
      return undefined;
    }
    case 'back': { // the punch goes up and the sheet comes back a little
      const rest = Math.max(press.start, press.peak * (1 - state.spring)); if (!press.idle) press.load = press.peak + (rest - press.peak) * clamp(state.t / 0.14, 0, 1); if (state.t < BEND.away) return undefined; press.t = 0;
      if (press.idle) { press.phase = 'open'; return undefined; }
      const off = rest - deg;
      if (state.face !== line.way) { if (rest < BEND.least) { press.phase = 'open'; return undefined; } state.amounts[bend.name] = -rest / deg; state.tries[line.kind] = (state.tries[line.kind] || 0) + 1; fail(state, 'wrong', COST.wrong, [[bend]]); return undo(state); }
      state.amounts[bend.name] = rest / deg; for (const b of line.ride.filter((_, i) => i === 0)) state.amounts[b.name] = Math.min(1, rest / deg);
      if (off > BEND.fit) { state.tries[line.kind] = (state.tries[line.kind] || 0) + 1; fail(state, 'over', COST.over, [[bend, ...line.ride.slice(0, 1)]], { off }); return undo(state); }
      if (off < -BEND.fit) { press.phase = 'open'; state.events.push({ type: 'short', off, held: press.peak, came: press.peak - rest }); return undefined; }
      press.off = off; press.held = press.peak; if (line.bends[1]) { press.phase = 'twin'; press.side = 1; press.start = 0; state.t = 0; press.hit = meets(part, state.amounts, line.bends[1], state.face); if (press.hit) press.blame = line; return undefined; }
      return finish(state, line);
    }
    case 'twin': { // the other side, on the same stop, by itself
      const u = state.t / BEND.twin; press.load = u < 0.35 ? 0 : u < 0.8 ? press.held * (u - 0.35) / 0.45 : press.held + (press.held * (1 - state.spring) - press.held) * Math.min(1, (u - 0.8) / 0.12);
      if (press.hit && u < 0.8 && press.load >= Math.abs(press.hit.amount) * deg) { press.phase = 'bang'; state.t = 0; state.events.push({ type: 'clash', what: press.hit.what, panel: press.hit.panel, line: line.kind }); return undefined; }
      if (u >= 1) { state.amounts[line.bends[1].name] = state.amounts[line.bends[0].name]; for (const b of line.ride) state.amounts[b.name] = 1; return finish(state, line); } return undefined;
    }
    case 'bang': { // the sheet has met something: one sees it, then the line that is in the way is laid flat again
      if (state.t < BEND.bang) return undefined; const one = press.blame, kinds = one ? [[...one.bends, ...one.ride]] : []; if (press.load > 0 && one !== line) kinds.push([...line.bends, ...line.ride]);
      if (press.load > 0) state.amounts[bend.name] = state.face * line.way * press.load / deg; if (one) delete state.made[one.kind]; fail(state, 'unbend', COST.unbend, kinds, { line: one?.kind, first: one && one !== line ? line.kind : null }); press.undo.next = one !== line ? one : null; return undo(state);
    }
    case 'undo': if (state.t >= BEND.open) { for (const kind of press.undo.kinds) for (const b of kind) delete state.amounts[b.name]; const { why, next: to } = press.undo; press.phase = 'open'; press.load = 0; press.undo = null; press.side = 0; if (why === 'wrong') { state.face = lineOf(state).way; state.slide = BEND.move; } if (to) { state.pick = part.lines.indexOf(to); state.slide = BEND.move; } } return undefined;
    default: return undefined;
  }
}
function undo(state) { const { press } = state; press.undo.from = { ...state.amounts }; press.phase = 'undo'; press.t = 0; state.t = 0; return undefined; }
function finish(state, line) {
  const { press } = state, off = press.off, size = Math.abs(off), grade = size <= BEND.perfect ? 'perfect' : size <= BEND.good ? 'good' : 'fit'; const times = timesOf(state), gain = grade === 'perfect' ? times : 0; if (grade === 'fit') state.streak = 0; else state.streak++; if (gain) win(state, gain);
  const points = POINTS[grade] * times; state.score += points; state.best = Math.max(state.best, state.streak); state.made[line.kind] = { off, n: ++state.bends, grade }; state.worst = Math.abs(off) > Math.abs(state.worst) ? off : state.worst;
  press.phase = 'open'; press.side = 0; press.load = 0; press.t = 0; state.events.push({ type: 'made', grade, off, line: line.kind, points, times, gain, held: press.held, came: press.held * state.spring }); return undefined;
}

export function step(state, input = {}) {
  state.events.length = 0; if (state.over) return; state.time += STEP; state.t += STEP;
  if (state.stage !== 'check' && !(state.stage === 'cut' && !state.run.on)) state.clock = Math.max(0, state.clock - STEP); // (the clock starts with the torch, and rests while the part is measured)
  switch (state.stage) {
    case 'cut': if (follow(state, input, wayOf(state.part), CUT)) { state.cutShare = cells(state.run); const clean = !state.run.slips && state.cutShare >= GAIN.share, points = Math.round(POINTS.cut * state.cutShare); if (clean) { state.streak++; win(state, GAIN.clean); } state.score += points; state.events.push({ type: 'cut', share: state.cutShare, points, gain: clean ? GAIN.clean : 0 }); next(state, 'lay'); } break;
    case 'lay': if (state.t > 1.3) { next(state, 'bend'); state.pick = 0; } break;
    case 'bend': pressing(state, input); if (state.stage === 'weld') state.run = newRun(SEAM.long, WELD.pace); break;
    case 'weld': if (follow(state, input, null, WELD)) { state.weldShare = cells(state.run); const points = Math.round(POINTS.weld * state.weldShare); state.score += points; state.events.push({ type: 'weld', share: state.weldShare, points }); next(state, 'check'); } break;
    case 'check': if (state.t > STEP * 1.5 || !state.log.some((one) => one.level === state.level)) { if (!state.log.some((one) => one.level === state.level)) { state.score += POINTS.part; state.log.push({ level: state.level, key: state.part.key, title: state.part.title, cut: state.cutShare, weld: state.weldShare, worst: state.worst, scars: state.scars, made: { ...state.made } }); state.events.push({ type: 'done', level: state.level }); } }
      if (state.t > (state.level === LEVELS.length - 1 ? 3.4 : 2.6) || (state.t > 0.7 && input.next)) { if (state.level === LEVELS.length - 1) { state.score += Math.round(POINTS.second * state.clock); state.over = 'won'; } else begin(state, state.level + 1); } break;
    default:
  }
  if (state.clock <= 0 && !state.over && state.stage !== 'check') { state.over = 'time'; state.events.push({ type: 'late' }); }
}
export const result = (state) => (state.over ? { ok: state.over === 'won', finished: true, score: Math.round(state.score), parts: state.log.length, of: LEVELS.length, clock: state.clock, log: state.log, streak: state.best, seconds: state.time } : null);

/* ---------- the arcade's own player ---------- */
export function bot(skill = 1) {
  let level = -1, want = 0, dead = 0, n = 0;
  return (state) => {
    if (state.level !== level) { level = state.level; dead = 0; } const slack = 1 - skill, chance = () => hash(state.seed * 31 + (++n)) - 0.5;
    if (state.stage === 'cut' || state.stage === 'weld') {
      const { run } = state, way = state.stage === 'cut' ? wayOf(state.part) : null, share = run.v / run.pace, sharp = way ? Math.abs(bendAt(way, run.s + run.v * 0.12)) > 0.02 : false, aim = sharp ? 0.92 : 1.16, soon = way ? bendAt(way, run.s + run.v * 0.05) * run.v * run.v * CUT.push[level] * 0.08 : 0;
      const d = run.d + run.w * 0.05 + soon + slack * 3 * Math.sin(state.time * 2.1), idle = 0.6 + 2 * slack; return { go: share < aim, steer: Math.abs(d) < idle ? 0 : -Math.sign(d) };
    }
    if (state.stage === 'check') return {};
    if (state.stage !== 'bend') return {};
    const { press } = state, order = state.part.order, line = state.part.lines.find((one) => one.kind === order.find((kind) => state.made[kind] === undefined)); if (!line) return {};
    if (press.phase === 'open') { if (dead > 0) { dead -= STEP; return {}; } if (lineOf(state) !== line) return { pick: line.kind }; if (state.face !== line.way) return { flip: true }; if (state.slide > 0) return {}; want = line.bends[0].degrees / (1 - state.spring) + chance() * 9 * slack; return { press: true }; }
    if (press.phase === 'down') { dead = 0.12 + 0.4 * slack; return { press: press.load < want }; } return {};
  };
}
