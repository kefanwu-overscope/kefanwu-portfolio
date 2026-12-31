// STRETCH GOAL, the tensile tester's rules (project materialTest): turn the crank and the sample gets longer and worth more; bank whenever you like; if it
// snaps first, the round is lost. Five samples, the project's: fabric in three directions, LDPE film, a bamboo rod in bending. Where each one breaks is
// drawn from a spread and never shown; what it looks and sounds like on the way there is honest, but not exact.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: no number in here is a measurement, a result or a limit of the real materials, and none
// is shown with a unit. The model, the scene and the players it was tuned with: tools/studio-play-20270119/stretch.md.
//
// Each constant says where it comes from:  PUBLISHED on this site   TEXTBOOK the usual form   PLAY chosen for play

export const STEP = 1 / 120; // s (PLAY: twice a 60 Hz picture)

export const clamp = (value, low = 0, high = 1) => (value < low ? low : value > high ? high : value);
export const mix = (a, b, u) => a + (b - a) * u;
export const smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const near = (seconds) => 1 - Math.exp(-STEP / seconds); // the share of the way to its goal that something with this time constant goes in one step
// A number from 0 to 1 for a pair of whole numbers, always the same one: a run can be told again from its seed. (The same function as in race-core.js.)
export function chance(seed, n) {
  let h = (Math.imul(seed | 0, 0x9e3779b1) ^ Math.imul((n | 0) + 0x6d2b79f5, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// ---- the crank (PLAY) ----
export const PACE = 1.2;            // turns a second that count as pace 1: a relaxed circle with a mouse or a thumb
export const PACE_MOST = 2;         // faster than this the crank does not go
export const HOLD = Object.freeze({ from: 0.7, to: 1.7, over: 2.6 }); // the hold button: it starts at this pace and speeds up to that one within so many seconds
const FOLLOW = 0.07, LAG = 0.03;    // s, how closely the crank follows a circling finger, and its own weight
const LET_GO = 0.08;                // s, a released button: the crank runs out
const CATCH = 0.3, TURN_BACK = 1.2; // rad: the way round is settled after so much; so much backwards and it counts the other way (either way round pulls, rubbing to and fro does not)
const JUMP = 2;                     // rad in one step: the finger went across the middle, that is no turn

// ---- what pace does (PLAY) ----
export const TIMES_MOST = 3;        // the multiplier's top; it starts at 1
const TIMES = Object.freeze({ from: 0.3, over: 1.4, up: 1.7, eased: 4, rest: 1.8 }); // it goes towards 1 + 2 * (pace - from) / over, steady, with these seconds: up, down while one still turns, down in a rest
const UNSTEADY = 0.35;              // an uneven crank gets only this share of it
const MEAN = 0.8, WOBBLE = 0.6;     // s, over which the crank's evenness is judged
const HEAT = Object.freeze({ from: 0.75, over: 1.05, up: 1, down: 0.7, rattle: 0.35 }); // haste weakens the sample: from which pace, full after so much more, seconds, and what jerking adds
const REST = 0.15;                  // below this pace the sample rests: it creeps, its load eases, the haste goes out of it

// ---- the points (PLAY) ----
export const POINTS = 1000, POWER = 1.7; // a pull to the longest a sample ever gets, at x1; the last bit is worth most
export const DARE = Object.freeze([ // how near to the break it was banked: share of the way, factor, words
  Object.freeze({ from: 1, times: 2.5, word: 'Last thread' }), Object.freeze({ from: 0.96, times: 2, word: 'Hair\'s breadth' }), Object.freeze({ from: 0.9, times: 1.6, word: 'Close call' }),
  Object.freeze({ from: 0.8, times: 1.3, word: 'Good nerve' }), Object.freeze({ from: 0, times: 1, word: 'Safe' })]);
export const STREAK = 0.25, STREAK_MOST = 4, STREAK_FROM = 0.8; // each daring bank in a row adds so much for the next one; a safe one adds nothing, a snap ends it
export const TEAR = 0.16;           // s from the first tear to the snap: a bank that lands in it still counts

// ---- time, in seconds (PLAY) ----
export const CLOCK = 16;            // for one sample, from its first turn; then it is banked as it is
export const WAIT = 8;              // untouched for so long, the clock starts by itself
export const BELL = 3;              // the last seconds are rung
export const REVEAL = Object.freeze([0.3, 1]); // after a bank the machine pulls on until it snaps: at least, at most
export const BROKEN = 1.05, SWAP = 0.8; // the pieces are looked at (the scene tells the break slowly); the next sample comes in

// ---- the samples ----
// top      mm of travel, the longest one ever gets (PLAY). PUBLISHED: fabric still carried its load at 20 mm, so none breaks before that here
// low      the shortest one is this share of the longest; between them each is as likely as another (PLAY)
// turns    of the crank for the whole of it (PLAY)
// weak     the share of its strength that haste takes: most for the film (TEXTBOOK: polymers break earlier when pulled fast; the size is PLAY)
// creep    the share of `top` it gives by itself in one rest: most across the bias (TEXTBOOK kind, PLAY size)
// thin     the visible sign: [from which share of its life, and that much earlier or later]; `eases`: the curve; `voice`: the sound. PLAY, all of them
// threads  single threads or fibres that go: [fewest, most, first at], jolt: what each adds to the haste, drop: what each takes from the load
// curve    share of the way, share of the picture's height: the kind of curve each one has. PUBLISHED kind (project page, charts): fabric along and across bends
//          early, then climbs; at 45 degrees it is softer and flattens; film gives way early and runs level; a rod goes straight up, then falls in steps.
//          The numbers are drawn, not the project's records.
export const MATERIALS = Object.freeze([
  { key: 'md', kind: 'fabric', name: 'Fabric MD', hint: 'Count the threads.', top: 46, low: 0.62, turns: 11, weak: 0.14, creep: 0.012, relax: 0.1, thin: [0.62, 0.07], eases: [0.7, 0.1, 0.35], voice: [0.45, 0.08], threads: [5, 8, 0.55], jolt: 0.1, drop: 0.02,
    curve: [0, 0, 0.06, 0.14, 0.15, 0.25, 0.3, 0.4, 0.5, 0.57, 0.75, 0.77, 1, 0.97] },
  { key: 'film', kind: 'film', name: 'LDPE film', hint: 'Watch the neck. Slow is stronger.', top: 260, low: 0.52, turns: 16, weak: 0.3, creep: 0.03, relax: 0.18, thin: [0.5, 0.08], eases: [0.78, 0.1, 0.4], voice: [0.55, 0.1], threads: [0, 0, 1], jolt: 0, drop: 0,
    curve: [0, 0, 0.02, 0.36, 0.05, 0.53, 0.08, 0.56, 0.12, 0.545, 0.3, 0.59, 0.6, 0.63, 1, 0.66] },
  { key: 'bias', kind: 'fabric', name: 'Fabric 45\u00b0', hint: 'It creeps when you rest.', top: 62, low: 0.52, turns: 14, weak: 0.16, creep: 0.06, relax: 0.2, thin: [0.45, 0.08], eases: [0.62, 0.1, 0.35], voice: [0.5, 0.1], threads: [2, 4, 0.6], jolt: 0.1, drop: 0.025,
    curve: [0, 0, 0.1, 0.13, 0.25, 0.27, 0.5, 0.41, 0.75, 0.51, 1, 0.58] },
  { key: 'td', kind: 'fabric', name: 'Fabric TD', hint: 'It warns late.', top: 46, low: 0.52, turns: 14, weak: 0.14, creep: 0.015, relax: 0.1, thin: [0.76, 0.05], eases: [0.82, 0.07, 0.35], voice: [0.62, 0.08], threads: [3, 6, 0.74], jolt: 0.14, drop: 0.03,
    curve: [0, 0, 0.06, 0.12, 0.15, 0.21, 0.3, 0.35, 0.5, 0.51, 0.75, 0.7, 1, 0.89] },
  { key: 'rod', kind: 'rod', name: 'Bamboo rod', hint: 'Go easy. Past the gold line, everything doubles.', top: 11, low: 0.56, turns: 14, weak: 0.36, creep: 0.008, relax: 0.06, thin: [1, 0], eases: [0.8, 0.08, 0.2], voice: [0.4, 0.1], threads: [7, 9, 0.5], jolt: 0.12, drop: 0.13,
    curve: [0, 0, 0.03, 0.05, 0.36, 0.9, 0.42, 0.95, 1, 1.3] },
].map((one) => Object.freeze({ ...one, curve: Object.freeze(one.curve) })));
export const GOLD = 0.64;           // the last sample's gold line, share of `top`: banked beyond it, the whole score doubles (PLAY)

// ---- its shape, in the project's own millimetres ----
export const JAW = Object.freeze({ low: 430, gauge: 100 }); // PUBLISHED: 100 mm between the jaws; the height is the tour model's (project-model-tour-materialTest-setup-20261227.js)
const FILM = Object.freeze({ knee: 12, first: 0.12, drawn: 3.25, shoulder: 0.09, held: 0.05, waist: 1.5, wide: 0.05 }); // the tour's own neck (…-shapes-20261227.js); the waist in it is ours
const ROD = Object.freeze({ reach: 36.685, roller: 7.965, round: 15.93, bow: 3 }); // PUBLISHED span 73.37 mm; radii of the tour's fixture; 3 mm: how far it bows before it cracks (PLAY)
const NARROW = Object.freeze({ md: 0.05, td: 0.05, bias: 0.24 }); // how much narrower a strip gets over `top` (PLAY; at 45 degrees the weave shears, TEXTBOOK)

const table = (list, x) => { let i = 0; while (i < list.length - 4 && list[i + 2] < x) i += 2; return mix(list[i + 1], list[i + 3], clamp((x - list[i]) / (list[i + 2] - list[i]))); };

// ---- a new run ----
// options: { rounds: [indices of MATERIALS], for tests }
export function create({ seed = 1, options = {} } = {}) {
  const rounds = (options.rounds || MATERIALS.map((one, i) => i)).slice();
  const state = {
    seed, tick: 0, time: 0, score: 0, events: [], done: false,
    rounds, round: 0, phase: 'ready', since: 0, // ready, pull, tear, reveal, broken, swap (seconds in it)
    streak: 0, doubled: false, results: [],
    hand: { grip: null, way: 0, run: 0, back: 0, owed: 0, held: 0, bank: true }, crank: { angle: 0, speed: 0, pace: 0, mean: 0, wobble: 0, steady: 0, even: 0 },
    sample: null, curve: [],
  };
  state.sample = draw(state); return state;
}
const materialOf = (state, round = state.round) => MATERIALS[state.rounds[round]];

// The sample of this round. What is under `hidden` decides, and is never shown; everything else may be drawn.
function draw(state) {
  const material = materialOf(state), pick = ((n) => () => chance(state.seed, 1000 * (state.round + 1) + n++))(0), about = ([middle, spread]) => middle + (2 * pick() - 1) * spread;
  const limit = mix(material.low, 1, pick()), [fewest, most, first] = material.threads, count = Math.round(mix(fewest - 0.49, most + 0.49, pick())), goes = [];
  // Threads go at shares of the strain, closer together towards the end, none exactly where one expects it.
  for (let i = 0; i < count; i++) goes.push(clamp(first + (0.985 - first) * (1 - (1 - (i + 0.5) / count) ** 1.7) + (2 * pick() - 1) * 0.04, 0.2, 0.992));
  if (count && pick() < 0.3) goes.push(mix(0.25, first - 0.05, pick())); // (a weak one now and then, much too early)
  goes.sort((a, b) => a - b);
  const at = mix(0.36, 0.64, pick());
  return {
    material: material.key, stretch: 0, haste: 0, times: 1, level: 2, pot: 0, slack: 0, ease: 0, clock: CLOCK,
    gold: state.round === state.rounds.length - 1 && material.kind === 'rod' ? GOLD : null, past: false, neck: false,
    at, side: pick() < 0.5 ? -1 : 1, // where along it (0 low, 1 high) and from which edge it will go
    threads: goes.map((unused, i) => ({ gone: false, age: 0, at: clamp(at + (2 * pick() - 1) * 0.09, 0.08, 0.92), across: i % 3 === 2 ? 2 * pick() - 1 : pick() < 0.5 ? -1 : 1, long: mix(0.4, 1, pick()) })),
    thin: 0, sag: 0, voice: 0, load: 0, lost: 0, hasty: 0, spare: null, broken: null, creak: 0.4,
    // `...End` how strong each sign has become when it breaks: so none of them can be read to the last bit
    hidden: { limit, worst: 0, goes, thinFrom: about(material.thin), thinEnd: mix(0.55, 1, pick()), sagFrom: about(material.eases), sagEnd: mix(0.35, 1, pick()), voiceFrom: about(material.voice), voiceEnd: mix(0.5, 1, pick()), wave: [6.3 * pick(), 6.3 * pick()], creaks: 0, used: null, runs: 0 },
  };
}

// ---- the hand ----
// input, everything optional: grip  the angle of finger or mouse about the crank's middle, rad (atan2), while it cranks; leave it out when it does not
//                             hold  true while the Crank button or key is down
//                             bank  true when Bank is pressed (only its going down counts)
function crankBy(state, input) {
  const { hand, crank } = state, { grip, hold } = input;
  if (Number.isFinite(grip)) {
    if (hand.grip !== null) {
      let way = (grip - hand.grip) % (2 * Math.PI); if (way > Math.PI) way -= 2 * Math.PI; else if (way < -Math.PI) way += 2 * Math.PI;
      if (Math.abs(way) < JUMP) {
        if (!hand.way) { hand.run += way; if (Math.abs(hand.run) > CATCH) { hand.way = Math.sign(hand.run); hand.owed += Math.abs(hand.run); hand.run = 0; } }
        else if (way * hand.way >= 0) { const more = Math.abs(way) - hand.back; hand.back = Math.max(0, -more); hand.owed += Math.max(0, more); }
        else { hand.back += Math.abs(way); if (hand.back > TURN_BACK) { hand.way = -hand.way; hand.back = 0; } }
      }
    }
    hand.grip = grip;
  } else { hand.grip = null; hand.way = 0; hand.run = 0; hand.back = 0; }
  hand.owed = Math.min(hand.owed, 2 * Math.PI * PACE * PACE_MOST * FOLLOW);
  hand.held = hold === true ? hand.held + STEP : 0;
  const button = hold === true ? PACE * mix(HOLD.from, HOLD.to, smooth(hand.held / HOLD.over)) : 0, circle = hand.owed / (2 * Math.PI * FOLLOW);
  const goal = Math.min(PACE * PACE_MOST, Math.max(button, circle));
  crank.speed += (goal - crank.speed) * near(hold === true || goal < crank.speed && !hand.owed ? LET_GO : LAG); if (goal === 0 && crank.speed < 0.004) crank.speed = 0;
  hand.owed = Math.max(0, hand.owed - crank.speed * 2 * Math.PI * STEP); if (hand.owed < 1e-6) hand.owed = 0;
  judge(state);
}
function judge({ crank }) {
  crank.angle = (crank.angle + crank.speed * 2 * Math.PI * STEP) % (2 * Math.PI); crank.pace = crank.speed / PACE;
  crank.mean += (crank.pace - crank.mean) * near(MEAN); crank.wobble += (Math.abs(crank.pace - crank.mean) - crank.wobble) * near(WOBBLE);
  crank.steady = clamp(1 - (crank.wobble / Math.max(0.35, crank.mean) - 0.12) / 0.5);
}

// ---- the sample under load ----
export const strength = (material, haste) => 1 - material.weak * haste;
function pull(state, pace, { alone = false } = {}) {
  const { sample: s, crank } = state, m = materialOf(state), h = s.hidden, resting = pace < REST;
  // haste, and the multiplier
  if (!alone) {
    const rush = clamp((pace - HEAT.from) / HEAT.over) ** 1.2 + (resting ? 0 : HEAT.rattle * (1 - crank.steady) * Math.min(1, pace));
    s.haste += (clamp(rush) - s.haste) * near(rush > s.haste ? HEAT.up : HEAT.down);
    const goal = 1 + (TIMES_MOST - 1) * clamp((pace - TIMES.from) / TIMES.over) * mix(UNSTEADY, 1, crank.steady);
    s.times += (goal - s.times) * near(goal > s.times ? TIMES.up : resting ? TIMES.rest : TIMES.eased);
    if (2 * s.times + 0.1 >= s.level + 1) { s.level++; state.events.push({ type: 'hotter', times: s.level / 2 }); } else if (s.level > 2 && 2 * s.times < s.level - 0.6) { s.level--; if (s.level === 2) state.events.push({ type: 'cooled' }); }
    crank.even = crank.steady > 0.8 && pace > 0.5 ? crank.even + STEP : 0; if (crank.even >= 1.5 && crank.even - STEP < 1.5) state.events.push({ type: 'steady' });
  }
  // longer: by the crank, or by itself while it rests
  let more = pace * PACE * STEP / m.turns;
  if (resting) { const gives = s.slack * near(0.7); s.slack -= gives; more += gives; } else s.slack += (m.creep * Math.min(1, 2 * s.load) - s.slack) * near(1.2);
  s.ease += ((resting ? 1 : 0) - s.ease) * near(resting ? 1.1 : 0.25);
  const was = s.stretch; s.stretch += more;
  if (!alone && more > 0) s.pot += POINTS * (s.stretch ** POWER - was ** POWER) * s.times;
  // how far gone it is: `life` by its length alone, `strain` with the haste in it
  const life = s.stretch / h.limit, strain = life / strength(m, s.haste), grew = strain > h.worst; if (grew) h.worst = strain;
  h.goes.forEach((level, i) => {
    const thread = s.threads[i]; if (thread.gone) { thread.age += STEP; return; } if (h.worst < level) return;
    thread.gone = true; s.hasty = s.haste; s.lost = 1 - (1 - s.lost) * (1 - m.drop); if (!alone) s.haste = Math.min(1, s.haste + m.jolt); state.events.push({ type: m.kind === 'rod' ? 'crack' : 'thread', at: thread.at, across: thread.across, count: s.threads.filter((one) => one.gone).length, after: alone });
  });
  if (m.kind === 'film' && !s.neck && s.stretch * m.top >= FILM.knee) { s.neck = true; state.events.push({ type: 'neck' }); }
  if (s.gold && !s.past && s.stretch >= s.gold) { s.past = true; state.events.push({ type: 'gold' }); }
  // the signs. What is seen of the material stays; the sound and the curve follow the strain of this moment, so they quiet down in a rest.
  const wave = 0.05 * Math.sin(2.3 * state.time + h.wave[0]) + 0.035 * Math.sin(5.1 * state.time + h.wave[1]), moving = clamp(pace / 0.4);
  s.thin = Math.max(s.thin, h.thinFrom < 1 ? h.thinEnd * clamp((life - h.thinFrom) / (1 - h.thinFrom)) ** 1.25 : 0);
  s.sag = h.sagEnd * smooth((strain - h.sagFrom) / (1.03 - h.sagFrom));
  s.voice += (clamp(h.voiceEnd * clamp((strain - h.voiceFrom) / (1 - h.voiceFrom)) ** 1.3 + wave * clamp(3 * life - 1)) * mix(0.35, 1, moving) - s.voice) * near(0.12);
  s.load = Math.max(0, table(m.curve, s.stretch) * (1 - m.eases[2] * s.sag) * (1 - s.lost) * (1 - m.relax * s.ease) * (1 + 0.05 * clamp(pace - 1, -1, 1)));
  s.creak -= STEP * moving * (0.25 + 8 * s.voice ** 2); if (s.creak < 0) { s.creak = -Math.log(1 - 0.999 * chance(state.seed ^ 0x5bd1, 1000 * (state.round + 1) + h.creaks++)); if (life > 0.2) state.events.push({ type: 'creak', strength: s.voice }); }
  return strain;
}

// ---- banking and breaking ----
export const dareOf = (used) => DARE.find((one) => used >= one.from) || DARE[DARE.length - 1];
export const streakTimes = (streak) => 1 + STREAK * Math.min(streak, STREAK_MOST);
function bank(state, { bell = false } = {}) {
  const s = state.sample, m = materialOf(state), h = s.hidden, used = state.phase === 'tear' ? 1 : Math.min(0.9999, s.stretch / h.limit / strength(m, s.haste)), dare = dareOf(used), series = streakTimes(state.streak);
  const points = Math.round(s.pot * dare.times * series), end = Math.max(s.stretch, h.limit * strength(m, s.haste)), spare = (end - s.stretch) * m.turns / PACE;
  state.score += points; const doubled = !!s.gold && s.stretch >= s.gold; if (doubled) { state.score *= 2; state.doubled = true; }
  state.streak = used >= STREAK_FROM ? Math.min(STREAK_MOST, state.streak + 1) : state.streak;
  s.spare = spare; h.used = used; h.end = end; h.runs = (end - s.stretch) / clamp(spare, ...REVEAL);
  state.results.push({ material: m.key, points, pot: Math.round(s.pot), dare: dare.times, word: dare.word, series, used, spare, snapped: false, doubled, bell, stretch: s.stretch });
  state.events.push({ type: 'bank', points, dare: dare.times, word: dare.word, series, bell }); if (doubled) state.events.push({ type: 'double', score: state.score });
  enter(state, 'reveal');
}
function snap(state) {
  const s = state.sample, m = materialOf(state), banked = state.phase === 'reveal';
  if (!banked) { state.streak = 0; state.results.push({ material: m.key, points: 0, pot: Math.round(s.pot), dare: 0, word: 'Snapped', series: 1, used: 1, spare: 0, snapped: true, doubled: false, bell: false, stretch: s.stretch }); }
  for (const thread of s.threads) thread.gone = true;
  s.broken = { age: 0, banked }; s.lost = 1; s.load = 0; s.voice = 0; state.events.push({ type: 'snap', banked, spare: s.spare ?? 0, lost: banked ? 0 : Math.round(s.pot) }); enter(state, 'broken');
}
const enter = (state, phase) => { state.phase = phase; state.since = 0; };

export function step(state, input) {
  state.events.length = 0; if (state.sample.broken) state.sample.broken.age += STEP; if (state.done) return;
  input = input || {}; state.tick++; state.time = state.tick * STEP; state.since += STEP; const s = state.sample, wants = input.bank === true && !state.hand.bank; state.hand.bank = input.bank === true;
  if (state.phase === 'reveal') { // the machine pulls on by itself, at the haste it was left with: that is where it would have gone
    const pace = s.hidden.runs; state.crank.speed += (pace * materialOf(state).turns - state.crank.speed) * near(LET_GO); judge(state); state.hand.owed = 0; state.hand.grip = null; pull(state, pace * materialOf(state).turns / PACE, { alone: true }); note(state);
    if (s.stretch >= s.hidden.end - 1e-9) snap(state); return;
  }
  crankBy(state, input);
  if (state.phase === 'broken') { if (state.since >= BROKEN) { if (state.round + 1 >= state.rounds.length) { state.done = true; state.events.push({ type: 'over' }); } else enter(state, 'swap'); } return; }
  if (state.phase === 'swap') { if (state.since < SWAP) return; state.round++; state.sample = draw(state); state.curve = []; enter(state, 'ready'); state.events.push({ type: 'round', round: state.round, material: state.sample.material }); return; }
  if (wants && s.pot < 1 && ['ready', 'pull'].includes(state.phase)) state.events.push({ type: 'early' }); // (nothing to bank yet: say so)
  if (state.phase === 'ready') { if (state.crank.pace < 0.05 && state.since < WAIT) return; enter(state, 'pull'); state.events.push({ type: 'start' }); }
  // pull, tear
  const strain = pull(state, state.crank.pace); note(state);
  if (wants && s.pot >= 1) { bank(state); return; }
  if (state.phase === 'tear') { if (state.since >= TEAR) snap(state); return; }
  if (strain >= 1) { enter(state, 'tear'); state.events.push({ type: 'tear' }); return; }
  const before = s.clock; s.clock = Math.max(0, s.clock - STEP); if (Math.ceil(before) !== Math.ceil(s.clock) && s.clock > 0 && Math.ceil(s.clock) <= BELL) state.events.push({ type: 'bell', left: Math.ceil(s.clock) });
  if (s.clock === 0) { state.events.push({ type: 'time' }); if (s.pot >= 1) bank(state, { bell: true }); else { state.results.push({ material: s.material, points: 0, pot: 0, dare: 0, word: 'Not pulled', series: 1, used: 0, spare: 0, snapped: false, doubled: false, bell: true, stretch: 0 }); s.broken = null; enter(state, 'broken'); } }
}
// The live curve: [stretch, load, ...] thirty times a second, both as shares of the picture.
const EVERY = Math.round(1 / 30 / STEP);
const note = (state) => { if (state.tick % EVERY === 0) state.curve.push(Math.round(state.sample.stretch * 1e4) / 1e4, Math.round(state.sample.load * 1e4) / 1e4); };

// ---- the end ----
export function result(state) {
  if (!state.done) return null; const banked = state.results.filter((one) => one.points > 0), near = banked.reduce((best, one) => (!best || one.used > best.used ? one : best), null);
  return { ok: banked.length >= 3, finished: true, score: state.score, banked: banked.length, snapped: state.results.filter((one) => one.snapped).length, doubled: state.doubled, closest: near && { ...near }, rounds: state.results.map((one) => ({ ...one })), seconds: state.time };
}
// One sentence for the result.
export function words(end) {
  if (!end.banked) return 'Nothing banked. Press Bank before it goes.';
  if (end.doubled) return `Gold line passed: everything doubled. ${end.banked} of ${end.rounds.length} banked.`;
  if (end.snapped >= 3) return `${end.snapped} snapped. Bank once the scale turns yellow.`;
  return end.closest.used >= 0.9 ? `${end.banked} of ${end.rounds.length} banked, one with a hair to spare.` : `${end.banked} of ${end.rounds.length} banked. There was more in them.`;
}

// ---- what a visitor can perceive ----
// These four, and nothing under `hidden`, are what the scene shows and plays, and what a fair player may go by.
export const tells = ({ sample: s }) => ({ thin: s.thin, sag: s.sag, voice: s.voice, gone: s.threads.reduce((n, one) => n + (one.gone ? 1 : 0), 0) });
// How far gone someone would think it is who knows the materials: each sign read backwards at its usual strength, 0 to about 1.
// rested: what has gone went at the haste of that moment; with the haste out of it the rest holds better, so it counts for less.
export function reading(state, { thin, sag, voice, gone } = tells(state), rested = false) {
  const s = state.sample, m = materialOf(state), [fewest, most, first] = m.threads, list = [];
  const back = (value, end, from, power) => from + (1 - from) * Math.min(1.15, value / end) ** (1 / power);
  if (m.thin[0] < 1 && thin > 0.02) list.push([back(thin, 0.78, m.thin[0], 1.25) / strength(m, s.haste), 1.6]);
  if (sag > 0.03) list.push([m.eases[0] + (1.03 - m.eases[0]) * (0.5 - Math.sin(Math.asin(1 - 2 * Math.min(1, sag / 0.72)) / 3)), 0.8]);
  if (voice > 0.06 && state.crank.pace > 0.3) list.push([back(voice, 0.76, m.voice[0], 1.3), 0.8]);
  if (most && gone) list.push([(first + (0.985 - first) * (1 - Math.max(0, 1 - gone / ((fewest + most) / 2 + 0.3)) ** 1.7)) * (rested ? strength(m, s.hasty) / strength(m, s.haste) : 1), m.kind === 'rod' ? 1.6 : 1]);
  if (!list.length) return 0; const weight = list.reduce((sum, one) => sum + one[1], 0); return list.reduce((sum, one) => sum + one[0] * one[1], 0) / weight;
}

// What the tall scale of light shows, 0 to 1: how strained the sample looks. By the length and the signs alone, so it may be wrong by a little, and it comes
// down again when one eases off. Up to 0.6 nothing has begun yet; from 0.85 (red) it may go at any moment.
export const RED = 0.85;
export const strained = (state) => clamp(Math.max(0.6 * clamp(state.sample.stretch / 0.62), reading(state, undefined, true)));

// ---- the autopilot ----
// skill 0 to 1. It goes by the signs alone, turns a real crank, reacts late and misreads by what its skill leaves it.
export function bot(skill = 1, { seed = 11 } = {}) {
  skill = clamp(skill); let angle = 0, pace = 0, seen = [], start = -1, bias = 0, round = -1, press = false;
  const late = Math.round(mix(0.45, 0.2, skill) / STEP), blur = mix(0.16, 0.02, skill), dares = mix(0.8, 0.93, skill), fast = mix(0.9, 1.5, skill), slow = mix(0.8, 0.62, skill);
  return (state) => {
    if (start < 0 || state.tick < start) { angle = 0; pace = 0; seen = []; round = -1; } start = state.tick;
    if (round !== state.round) { round = state.round; seen = []; press = false; bias = blur * (chance(seed + state.seed, 77 + round) + chance(seed + state.seed, 177 + round) - 1); }
    if (state.phase !== 'ready' && state.phase !== 'pull' && state.phase !== 'tear') return {};
    seen.push(reading(state)); if (seen.length > late + 1) seen.shift(); const thinks = seen[0] ? seen[0] + bias : 0, s = state.sample, short = s.gold && !s.past && state.score > 0;
    const goal = short ? Math.min(fast, mix(1.1, 0.7, skill)) : mix(fast, slow, smooth((thinks - 0.6) / 0.22)); pace += (goal - pace) * near(0.25); angle += 2 * Math.PI * PACE * pace * STEP;
    press = !press && seen.length > late && (short ? false : thinks > (s.past ? mix(0.7, 0.78, skill) : dares));
    return { grip: angle % (2 * Math.PI), bank: press };
  };
}

// ---- the shapes the scene draws ----
// Everything in millimetres of the tour's model, heights from the bench. One call a picture.
export function pose(state) {
  const s = state.sample, m = materialOf(state), swap = state.phase === 'swap' ? clamp(state.since / SWAP) : 0, back = 1 - smooth((swap - 0.3) / 0.45), broken = s.broken, travel = s.stretch * m.top;
  const length = JAW.gauge + travel, gap = broken ? recoil(m, s) * (1 - Math.exp(-broken.age / 0.03)) : 0, from = JAW.low + s.at * length;
  return {
    kind: m.kind, material: m.key, next: state.phase === 'swap' && state.round + 1 < state.rounds.length ? materialOf(state, state.round + 1).key : null,
    travel, lift: (m.kind === 'rod' ? -1 : 1) * travel * back,       // the crosshead's way from its start: up in tension, down onto the rod
    there: 1 - smooth(swap / 0.38), coming: smooth((swap - 0.42) / 0.5), // the old sample going out, the new one coming in
    length, at: s.at, side: s.side, opening: broken ? 1 : state.phase === 'tear' ? clamp(state.since / TEAR) : 0, // how far the tear has run across
    lower: from - gap * s.at, upper: from + gap * (1 - s.at), gap,    // the two free ends once it has parted (each half keeps its jaw)
    pale: m.kind === 'fabric' ? s.thin : 0, waist: s.thin, threads: s.threads, ...(m.kind === 'rod' ? rodShape(s, m) : { bow: 0, fold: 0, crack: 0 }),
    shake: broken ? Math.exp(-broken.age / 0.09) : 0.5 * s.voice ** 2, crank: state.crank.angle,
  };
}
// How far the two ends fly apart, mm: fabric gives most of its stretch back, drawn film little, the rod's halves only part (TEXTBOOK kind, PLAY size).
const recoil = (m, s) => (m.kind === 'film' ? 14 + 0.12 * s.stretch * m.top : m.kind === 'fabric' ? 5 + 0.7 * s.stretch * m.top : 6);
// Bow, fold (rad) and depth of the crack: what rodProfile() of the tour's shapes takes. Its arms roll on the supports.
function rodShape(s, m) {
  const travel = s.stretch * m.top, crack = s.broken ? 1 : s.lost, bow = Math.min(travel, ROD.bow * table(m.curve, s.stretch) * (1 - crack)), rest = travel - bow; let fold = Math.atan(rest / ROD.reach);
  for (let i = 0; i < 8; i++) { const c = Math.cos(fold); fold -= (ROD.reach * Math.tan(fold) - ROD.round * (1 / c - 1) - rest) / (ROD.reach / (c * c) - ROD.round * Math.sin(fold) / (c * c)); }
  return { bow, fold, crack };
}
// A strip or the film from the lower jaw to the upper: [height above the lower jaw in mm, width as a share of the width as cut, ...], rows + 1 pairs, into `out`.
export function outline(state, rows = 160, out = new Float32Array(2 * (rows + 1))) {
  const s = state.sample, m = materialOf(state), total = 1 + s.stretch * m.top / JAW.gauge; let run = 0, was = 0;
  if (m.kind === 'fabric') { const narrow = NARROW[m.key] * s.stretch ** 0.8; for (let i = 0; i <= rows; i++) { const u = i / rows, free = smooth(Math.min(u, 1 - u) / 0.22); out[2 * i] = u * total * JAW.gauge; out[2 * i + 1] = 1 - narrow * free - (m.key === 'bias' ? 0.14 : 0.03) * s.thin * Math.exp(-(((u - s.at) / 0.1) ** 2)); } return out; }
  const { outside, neck, share } = neckAt(total);
  for (let i = 0; i <= rows; i++) {
    const u = i / rows, d = Math.abs(u - s.at), inside = share ? 1 - smooth((d - share * (u < s.at ? s.at : 1 - s.at) + FILM.shoulder / 2) / FILM.shoulder) : 0;
    const now = (outside + (neck - outside) * inside) * (1 + FILM.waist * s.thin * Math.exp(-(((u - s.at) / FILM.wide) ** 2))); if (i) run += (was + now) / 2 / rows; was = now;
    out[2 * i] = run; out[2 * i + 1] = mix(1, 1 / Math.sqrt(now), smooth(Math.min(u, 1 - u) / FILM.held));
  }
  for (let i = 0; i <= rows; i++) out[2 * i] *= total * JAW.gauge / run; return out;
}
// The film: even at first; from the knee a short length draws out, then its shoulders run to the grips; once they are there all of it goes on.
export function neckAt(total) {
  const travel = (total - 1) * JAW.gauge; if (travel <= FILM.knee) return { outside: total, neck: total, share: 0 };
  const outside = 1 + FILM.knee / JAW.gauge + 0.1 * (1 - Math.exp(-(travel - FILM.knee) / 60)), more = total - outside, neck = outside + more / FILM.first;
  if (neck < FILM.drawn) return { outside, neck, share: FILM.first }; const share = more / (FILM.drawn - outside); return share < 0.96 ? { outside, neck: FILM.drawn, share } : { outside, neck: outside + more / 0.96, share: 0.96 };
}
