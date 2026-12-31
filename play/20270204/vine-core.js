// GROWTH SPURT, the vine play's rules (vineRobot project): a rescue run through a half fallen duct. Hold and the vine grows, let go and it stops, reel and the
// spool takes it back the same way. As with the project's vines, new body comes out at the tip and what lies behind it does not move; so everything the tip has
// got past can still close on the body. Notes for the scene: tools/studio-play-20270119/vine.md.
// Rules only: no THREE, no DOM, no clock, no chance of its own. A game: no number in here is a measurement, a result or a limit of the project's robot.
export const STEP = 1 / 120; // s

// One line along the duct: s = 0 at its mouth, growing inwards; `tip` is how much body lies out, the body fills 0..tip. "Metres" are the play's own: the body is
// drawn thicker than a real one. What is higher than SIZE.low has room above it for the camera.
export const SIZE = Object.freeze({
  body: 0.15,                          // half the thickness of a firm body
  wide: 1.5, high: 1.8, low: 1.15,     // the duct inside; nothing that moves in it reaches higher than `low`, except the roof and the shutter
  jaw: 0.5, jawHigh: 0.5, jawOpen: 0.6, // a press: two jaws from the side walls, this long and high; half the way between them when open
  fan: 0.25, hub: 0.6, blade: 0.57,    // a fan stands across the duct: how deep, how high its middle, how long its three blades
  jet: 0.35, door: 0.2, toy: 0.39,     // a steam slot, the sliding door, the little robot's height
  nose: 0.1,                           // as long as the tip is less than this past a thing, it is still the tip that is in it
});

// ---- air (all PLAY). 0 is limp, 1 bursts. Never shown as a number, never as a pressure ----
export const REST = 0.45;              // where the air goes by itself when nobody touches anything ...
export const FALLS = 0.8, COMES = 0.55; // s, ... and how quickly, from above and from below
export const FILL = 0.19;              // 1/s, growing blows it up: from REST to a burst in 2.9 s without a pause
export const PUMP = 1.4;               // times as fast when the tip cannot move: that is how one blows oneself free
export const DRAIN = 0.17;             // 1/s, reeling lets it out
export const WARM = 0.09, NEAR = 4;    // 1/s, for each steam jet that blows on the body not farther than NEAR m behind the tip
export const CREAK = 0.78;             // from here the body creaks: at full hold more than 0.8 s before it bursts
export const HURRY = 0.265;            // 1/s, the fastest it rises once it creaks, whatever comes together: the creak is always heard 0.8 s before a burst
export const FIRM = [0.22, 0.34];      // below the first the tip does not move, above the second it grows at full speed
export const KINK = 0.2, STRAIGHT = 0.4; // reeling with less air than KINK folds the body; the spool waits until it is straight again
export const NEEDS = Object.freeze({ press: 0.5, fan: 0.31, door: 0.46, shutter: 0.64 }); // with this much air the body holds the thing up; with less it is pinched
export const LIP = 0.3, FOLD = 0.42;    // m the tip may hang and still get over the edge; m at which the body folds into the gap
export const SAG = 0.026, LOAD = 1.2;   // sag = SAG * reach^2 / (stiff * air^1.5), times LOAD with the little robot on the tip

// ---- the project's three bodies (published: circular, three-partition, stick-reinforced), as three ways to play ----
// flat: how much wider and lower than the round one they are drawn (the page's sections: 105 mm round; three chambers about 185 by 80; the rods' flat faces)
export const BODIES = Object.freeze({
  plain:  Object.freeze({ name: 'Plain', word: 'Quick', grow: 2.2, reel: 3.15, stiff: 0.66, needs: 0.07, kink: 0.03, flat: Object.freeze([1, 1]) }),
  three:  Object.freeze({ name: 'Three chambers', word: 'Balanced', grow: 2.05, reel: 2.95, stiff: 0.8, needs: 0, kink: 0, flat: Object.freeze([1.6, 0.8]) }),
  bamboo: Object.freeze({ name: 'Bamboo', word: 'Stiff', grow: 2, reel: 2.9, stiff: 2.4, needs: -0.14, kink: -0.06, flat: Object.freeze([1.5, 0.82]) }),
});

// ---- time and points (PLAY) ----
export const TIME = 90;                // s on the clock; mistakes take seconds from it and nothing else
export const COST = Object.freeze({ press: 5, fan: 5, steam: 4, door: 5, fold: 4, burst: 6 });
export const AGAIN = 2;                // s, for the same thing once more
export const STUN = 1, JOLT = 1.35, PATCH = 1.3;  // s without control after a knock on the way in, after one on the way out, after a burst
export const WARN = 0.9;               // s, every closing announces itself this long before
export const POINTS = Object.freeze({ piece: 60, close: 120, dash: 500, grab: 1500, out: 2500, second: 60, most: 5 });
export const CLOSE = Object.freeze({ press: 0.4, fan: 0.22, steam: 0.35, door: 0.45, floor: 0.35, roof: 0.4 }); // s to spare that count as a near miss
export const DROP = 0.16, RISE = 0.45; // s, how fast jaws close and open
export const DOOR = Object.freeze({ sensor: 3, closes: 2.15, stays: 1.3, opens: 0.6 }); // m before it; s
export const SHUTTER = Object.freeze({ sensor: 7, closes: 4.1 });
export const TURN = 0.9;               // s the camera takes to turn round once the little robot is held
export const CRACK = 1.75;             // s from the tip's first touch until a weak floor falls
export const BEAT = Object.freeze({ first: 3.4, from: 2.55, to: 2.0, faster: 0.07, shut: 0.6 }); // s: the way out has one beat for everything
export const ROOF = Object.freeze({ jump: 7, ask: [0.5, 2.3], start: 2.6, least: 1.5, prop: 0.3, dares: 3 }); // m: the most that comes down on one beat; how far past the tip it is marked, less for who is hard pressed and more for who is far ahead; where it never falls; how far behind a gate or a gap it is held up once; how many near misses it pays for
export const SIGHT = 7;                // m the lamp on the tip reaches: what is nearer than this is seen

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t;
// Seeded chance, 0..1, from two whole numbers.
export function chance(seed, n) { let h = Math.imul((seed | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((n | 0) + 0x7f4a7c15, 0xc2b2ae35); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }

// ---- the duct of a seed: hand-made pieces, easy ones first ----
let kept = null;
export function layout(seed = 1) {
  if (kept && kept.seed === seed) return kept;
  let n = 0; const dice = (a = 0, b = 1) => mix(a, b, chance(seed, ++n)), either = (list) => list[Math.min(list.length - 1, Math.floor(dice() * list.length))];
  const gates = [], holes = [], pieces = []; let s = 2.6;
  const gate = (kind, a, length, more = {}) => gates.push({ kind, a, b: a + length, index: gates.length, piece: pieces.length, ...more }) - 1;
  const piece = (kind, lead, make, tail = 0.6) => { const from = s, g = gates.length, h = holes.length; s += lead; make(); s += tail; pieces.push({ kind, index: pieces.length, from, to: s, gates: gates.slice(g).map((one) => one.index), holes: holes.slice(h).map((one) => one.index) }); };
  const press = (hard, phase = dice(0, 3)) => { gate('press', s, SIZE.jaw, { period: mix(3.3, 2.5, hard), hold: 0.75, phase }); s += SIZE.jaw; };
  const fan = (hard, more = {}) => { gate('fan', s, SIZE.fan, { period: mix(1.9, 1.45, hard), half: 0.18, phase: dice(0, 2), spin: dice() < 0.5 ? 1 : -1, ...more }); s += SIZE.fan; };
  const jet = (hard, phase, period) => { gate('steam', s, SIZE.jet, { period, hold: 0.85, phase, side: gates.length % 2 ? 1 : -1 }); s += SIZE.jet; };
  const hole = (width, weak) => { holes.push({ a: s, b: s + width, weak, index: holes.length, piece: pieces.length }); s += width; };
  const make = {
    press: (hard) => piece('press', 1.5, () => press(hard)),
    row: (hard) => piece('row', 1.4, () => { const period = mix(3.1, 2.6, hard), first = dice(0, 3), many = hard > 0.6 ? 3 : 2; for (let i = 0; i < many; i++) { if (i) s += 0.8; gate('press', s, SIZE.jaw, { period, hold: 0.75, phase: first - i * 0.72 }); s += SIZE.jaw; } }), // a wave that runs inwards
    fan: (hard) => piece('fan', 1.4, () => fan(hard)),
    fans: (hard) => piece('fans', 1.4, () => { fan(hard, { spin: 1 }); s += 0.9; fan(hard, { spin: -1 }); }),
    steam: (hard) => piece('steam', 1.3, () => { const period = mix(2.6, 2.2, hard), first = dice(0, 2), many = hard > 0.5 ? 3 : 2; for (let i = 0; i < many; i++) { if (i) s += 0.75; jet(hard, first + (i % 2) * period * 0.5, period); } }),
    gap: (hard) => piece('gap', 1.1, () => hole(mix(1.5, 2.1, hard), false)),
    floor: (hard) => piece('floor', 1.1, () => { hole(mix(1.75, 2, hard), true); s += 1; if (hard > 0.5) fan(0.3); else press(0.2); }),
    door: () => piece('door', DOOR.sensor + 0.9, () => { gate('door', s, SIZE.door); s += SIZE.door; }),
  };
  const shuffle = (list) => { for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(dice() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; } return list; };
  make.press(0);
  for (const kind of shuffle(['gap', 'fan'])) make[kind](dice(0, 0.35));
  for (const kind of shuffle(['steam', 'row'])) make[kind](dice(0.2, 0.7));
  for (const kind of shuffle(['floor', 'door', either(['gap', 'fans', 'steam', 'row', 'gap'])])) make[kind](dice(0.65, 1));
  make[either(['press', 'fan'])](1); // the last one stands guard, with the little robot in sight behind it
  const length = s + 1.9;
  gates.unshift({ kind: 'shutter', a: 0.45, b: 0.6, index: 0, piece: -1 }); // only on the way out; it stands first because it is nearest to the mouth
  gates.forEach((one, i) => { one.index = i; }); pieces.forEach((one) => { one.gates = one.gates.map((i) => i + 1); });
  const freeze = (list) => Object.freeze(list.map((one) => Object.freeze(one)));
  return (kept = Object.freeze({ seed, length, gates: freeze(gates), holes: freeze(holes), pieces: freeze(pieces) }));
}

// The air it takes to bring the tip over a gap this wide and onto the far edge.
export const needFor = (width, body = 'three', carrying = false) => (SAG * (carrying ? LOAD : 1) * width * width / (BODIES[body].stiff * LIP)) ** (2 / 3);

// ---- one run ----
export function create({ seed = 1, options = {} } = {}) {
  const duct = layout(seed), body = BODIES[options.body] ? options.body : 'three';
  const state = {
    game: 'vine', seed, body, tick: 0, time: 0, left: TIME, lost: 0, length: duct.length,
    phase: 'in', ended: null, done: false,           // 'in', 'touch' (the tip is at the little robot, reel to take it), 'out', 'done'; 'out', 'time', 'roof'
    act: 'rest', tip: 0.6, speed: 0, reach: 0.6,     // what it does now; m; m/s, plus inwards; the deepest it has been
    air: REST, creak: 0, slack: 0, want: [NEEDS.fan, CREAK],   // creak and slack 0..1: near a burst, near a fold; want: the good range of the air for what is under way and just ahead
    droop: 0, over: -1, stuck: null,                 // m the tip hangs below the floor; the hole it is over; why it does not move: 'pinch', 'lip', 'kink', 'shut' or null
    kinked: false, pinch: -1, held: 0,               // the pinching gate nearest to the tip, or -1; how long it has been holding a body that wants to move
    stun: 0, back: null,                             // s without control; where a knock takes the tip
    carrying: false, taking: 0, turn: 0,             // the little robot is held; 0..1 the tip folds in round it; 0..1 the camera turns round to the way out
    gates: duct.gates.map(() => ({ shut: 0, warn: 0, toShut: 99, toOpen: 0, blocked: false, pinched: false, onBody: false, angle: 0, lost: 0, mode: 0, timer: 0, near: 0, propped: false, knocks: 0 })),
    holes: duct.holes.map((one) => ({ gone: !one.weak, crack: -1, near: 0, propped: false })),
    beat: { n: 0, last: -9, at: 1e9, period: BEAT.from }, roof: { s: duct.length + ROOF.start, next: duct.length + ROOF.start, ask: ROOF.ask[0], spare: 9 },
    check: 0.6, pieceIn: 0, pieceOut: duct.pieces.length - 1, clean: true, // where a burst takes it back to; pieces done on the way in; the next one on the way out
    look: { kind: null, gate: -1, since: 0 },         // what the small second view shows: 'pinch' (which gate) or 'roof', and since when
    many: 1, score: 0, near: 0, dared: 0, hits: 0, bursts: 0, events: [],
  };
  timings(state, duct); return state;
}

// ---- when each thing closes ----
// Fills for each gate: blocked (the tip cannot be in it), toShut and toOpen (s until that changes), warn 0..1 (the last WARN seconds before it closes), shut 0..1 as drawn.
function timings(state, duct) {
  const { time, beat, phase } = state, out = phase === 'touch' || phase === 'out' || (phase === 'done' && beat.at < 1e8);
  for (let i = 0; i < duct.gates.length; i++) {
    const g = duct.gates[i], live = state.gates[i]; let toShut, toOpen, shut;
    if (g.kind === 'shutter' || (g.kind === 'door' && !out)) {
      const closes = g.kind === 'door' ? DOOR.closes : SHUTTER.closes;
      toShut = live.mode === 1 ? closes - live.timer : live.mode === 0 || live.mode === 5 ? 99 : 0; toOpen = live.mode === 2 ? DOOR.stays - live.timer + DOOR.opens * 0.5 : live.mode === 3 ? Math.max(0, DOOR.opens * 0.5 - live.timer) : live.mode === 4 ? 99 : 0;
      shut = live.mode === 1 ? clamp((live.timer - 0.4) / (closes - 0.4), 0, 1) : live.mode === 3 ? 1 - live.timer / DOOR.opens : live.mode === 0 || live.mode === 5 ? 0 : 1;
      live.warn = live.mode === 1 ? 1 : 0;
    } else if (out) { // one beat for everything
      const since = time - beat.last, before = beat.at - time; toOpen = since < BEAT.shut ? BEAT.shut - since : 0; toShut = toOpen > 0 ? 0 : before;
      shut = Math.max(clamp(1 - before / DROP, 0, 1), since < BEAT.shut ? 1 : clamp(1 - (since - BEAT.shut) / RISE, 0, 1)); live.warn = clamp(1 - before / WARN, 0, 1);
      if (g.kind === 'steam') shut = since < BEAT.shut ? 1 : 0.12 * live.warn;
    } else if (g.kind === 'fan') {
      const turn = (time - live.lost + g.phase) / g.period, u = turn - Math.floor(turn); live.timer = turn; // a blade is at the bottom whenever `turn` is whole
      toOpen = u < g.half ? (g.half - u) * g.period : u > 1 - g.half ? (1 - u + g.half) * g.period : 0; toShut = toOpen > 0 ? 0 : (1 - g.half - u) * g.period; shut = clamp(1 - (Math.min(u, 1 - u) - g.half) / 0.32, 0, 1); live.warn = clamp(1 - toShut / WARN, 0, 1);
    } else {
      const u = (((time + g.phase) % g.period) + g.period) % g.period; toOpen = u < g.hold ? g.hold - u : 0; toShut = toOpen > 0 ? 0 : g.period - u; live.warn = clamp(1 - (g.period - u) / WARN, 0, 1);
      shut = g.kind === 'steam' ? (toOpen > 0 ? 1 : 0.12 * live.warn) : Math.max(u < g.hold ? 1 : clamp(1 - (u - g.hold) / RISE, 0, 1), clamp(1 - (g.period - u) / DROP, 0, 1));
    }
    live.toShut = toShut; live.toOpen = toOpen; live.blocked = toOpen > 0 || toShut <= 0;
    live.shut += clamp(shut - live.shut, -STEP / 0.12, STEP / 0.12); if (g.kind === 'fan') live.angle = g.spin * live.timer * Math.PI * 2 / 3;
  }
}
// Doors that a sensor sets going, and a fan that leans on the body.
function machines(state, duct) {
  const { tip } = state, out = state.phase !== 'in';
  for (let i = 0; i < duct.gates.length; i++) {
    const g = duct.gates[i], live = state.gates[i], past = tip > g.b + SIZE.nose, inside = tip > g.a && !past;
    live.onBody = past; // the body lies in it
    if (g.kind === 'fan' && !out && past && live.blocked) live.lost += STEP; // the blade rests on the body: the fan stands
    if (g.kind === 'fan' && out && tip < g.a - 0.2) { // on the way out it snaps one blade on at every beat, once nothing lies in it any more
      const k = Math.floor(live.timer + 1e-6), u = live.timer - k, goal = live.blocked || live.toShut < DROP ? (u < 0.02 ? k : k + 1) : u > 0.51 ? k + 1.5 : k + 0.5; live.timer += Math.min(goal - live.timer, STEP / (2 * DROP));
    }
    if (g.kind === 'door' && out) { live.mode = 0; continue; } // the alarm opens it; from then on it goes with the beat
    const sensor = g.kind === 'door' ? !out && tip > g.a - DOOR.sensor && !past : g.kind === 'shutter' ? state.phase === 'out' && tip < SHUTTER.sensor : false;
    if (g.kind !== 'door' && g.kind !== 'shutter') continue;
    if (live.mode === 0 && sensor) { live.mode = 1; live.timer = 0; tell(state, g.kind, { gate: i, s: g.a }); }
    else if (live.mode === 1) { live.timer += STEP; if (live.timer >= (g.kind === 'door' ? DOOR.closes : SHUTTER.closes)) { live.mode = past || g.kind === 'shutter' ? 4 : 2; live.timer = 0; tell(state, 'shut', { gate: i, s: g.a }); if (inside && g.kind === 'door') knock(state, duct, i); } }
    else if (live.mode === 2) { live.timer += STEP; if (live.timer >= DOOR.stays) { live.mode = 3; live.timer = 0; } }
    else if (live.mode === 3) { live.timer += STEP; if (live.timer >= DOOR.opens) { live.mode = 0; live.timer = 0; } }
    else if (live.mode === 4 && !past && g.kind === 'door') { live.mode = 2; live.timer = 0; }
  }
}

const tell = (state, type, more) => { state.events.push({ type, tip: state.tip, ...more }); };
const pay = (state, points, more) => { state.score += points * (more ? state.many : 1); };
function lose(state, seconds) { state.lost += seconds; state.many = 1; state.clean = false; }
// Clear ground before the gate or the hole at `a`, `far` m from it if there is so much room: never in another thing and never over a hole.
function clearBefore(duct, a, far) {
  let free = 0.45; for (const g of duct.gates) if (g.index && g.a < a) free = Math.max(free, g.b + SIZE.nose); for (const h of duct.holes) if (h.a < a) free = Math.max(free, h.b);
  return Math.max(a - far, free + 0.15);
}
// A thing closed on the tip: it is thrown back to clear ground, on the side it came from.
function knock(state, duct, index) {
  if (state.stun > 0) return; const g = duct.gates[index], out = state.phase === 'out', seconds = state.gates[index].knocks ? AGAIN : COST[g.kind]; state.gates[index].knocks += 1; state.hits += 1; lose(state, seconds); // (somebody who is still learning one thing is not robbed of the whole round by it)
  if (g.kind === 'steam') state.air = Math.min(0.9, state.air + 0.08);
  state.stun = out ? JOLT : STUN; const room = state.roof.s - 0.2; // no room between the thing and the rubble: it is held where it is until the thing opens
  state.back = out ? Math.min(room < g.b + SIZE.nose ? state.tip : g.b + SIZE.nose + 0.35, room, state.length) : clearBefore(duct, g.a, 0.8); tell(state, 'hit', { by: g.kind, gate: index, seconds, to: state.back });
}
function burst(state) {
  state.bursts += 1; lose(state, COST.burst); state.stun = PATCH; state.air = 0; state.kinked = false; state.droop = Math.min(state.droop, LIP); state.back = state.phase === 'in' ? Math.min(state.check, state.tip) : state.tip; tell(state, 'burst', { seconds: COST.burst, to: state.back });
}
function closeCall(state, live, by, s, points = POINTS.close) {
  const way = state.phase === 'in' ? 1 : 2; if (live.near & way) return; live.near |= way; state.near += 1; pay(state, points, true); tell(state, 'close', { by, s, points: points * state.many });
}

export function step(state, input) {
  const duct = layout(state.seed), body = BODIES[state.body]; state.events.length = 0;
  if (!state.done) { state.tick += 1; state.time = state.tick * STEP; state.left = Math.max(0, TIME - state.time - state.lost); }
  else { state.time += STEP; }
  const { time } = state, before = state.tip;

  // The beat of the way out: everything closes, a piece of roof comes down, the next one is marked.
  if (!state.done && time >= state.beat.at) {
    const { beat, roof } = state; beat.n += 1; beat.last = beat.at; beat.period = Math.max(BEAT.to, BEAT.from - BEAT.faster * beat.n); beat.at += beat.period;
    const from = roof.s; roof.s = roof.next;
    if (state.phase === 'out' || state.phase === 'touch') { if (state.tip > roof.s) { tell(state, 'beat', { from, to: roof.s }); return finish(state, 'roof'); } }
    roof.spare = roof.s - state.tip; if (beat.n > 2) roof.ask = clamp(roof.ask + clamp(0.3 * (roof.spare - 1.2), -0.6, 0.25), ROOF.ask[0], ROOF.ask[1]);
    roof.next = Math.min(roof.s, Math.max(ROOF.least, roof.s - ROOF.jump, state.tip - roof.ask)); for (let i = 1; i < duct.gates.length; i++) { const g = duct.gates[i], edge = g.b + SIZE.nose + ROOF.prop; if (roof.next < edge && roof.s > edge && state.tip > g.a && !state.gates[i].propped) { state.gates[i].propped = true; roof.next = edge; } } // the frame of the thing the tip still stands before holds the roof up, once ...
    for (let i = 0; i < duct.holes.length; i++) { const h = duct.holes[i], edge = h.b + ROOF.prop, live = state.holes[i]; if (live.gone && roof.next < edge && roof.s > edge && state.tip > h.a && !live.propped) { live.propped = true; roof.next = edge; } } // ... and so does the far edge of a gap
    if (beat.n < 2) roof.next = Math.min(roof.s, Math.max(roof.next, state.length - 0.2)); tell(state, 'beat', { from, to: roof.s });
  }
  machines(state, duct); timings(state, duct);
  if (state.done) { rest(state); state.speed = 0; return; }

  // What the visitor does. Both at once: reeling wins.
  let act = input && input.reel ? 'reel' : input && input.grow ? 'grow' : 'rest';
  if (state.stun > 0) { state.stun = Math.max(0, state.stun - STEP); act = 'rest'; }
  state.act = act;

  // What lies on the body behind the tip.
  const { gates } = duct; let pinch = -1, warm = 0;
  for (let i = gates.length - 1; i >= 0; i--) {
    const g = gates[i], live = state.gates[i]; if (!live.onBody && !(g.kind === 'shutter' && live.mode === 4 && state.tip < g.b + 0.5)) { live.pinched = false; continue; }
    if (g.kind === 'steam') { if (live.blocked && state.tip - g.b < NEAR) warm += 1; continue; }
    const closed = g.kind === 'shutter' ? live.mode === 4 && state.tip < g.b + 0.5 : live.blocked, need = NEEDS[g.kind] + body.needs, was = live.pinched;
    live.pinched = closed && state.air < need + (was ? 0.02 : 0);
    if (live.pinched && !was) tell(state, 'pinch', { gate: i, s: g.b }); if (was && !live.pinched && closed) { tell(state, 'free', { gate: i, s: g.b }); if (g.kind === 'shutter') live.mode = 5; } // once blown up, the shutter stays up
    if (live.pinched && pinch < 0) pinch = i;
  }
  state.pinch = pinch;

  // How far the tip hangs.
  let over = -1; for (let i = 0; i < duct.holes.length; i++) {
    const h = duct.holes[i], live = state.holes[i];
    if (h.weak && !live.gone) { if (live.crack < 0 && state.phase === 'in' && state.tip > h.a && !state.back) { live.crack = 0; tell(state, 'crack', { hole: i, s: h.a }); } else if (live.crack >= 0) { live.crack += STEP; if (live.crack >= CRACK) { live.gone = true; tell(state, 'floor', { hole: i, s: h.a }); } } }
    if (live.gone && state.tip > h.a && state.tip < h.b) over = i;
  }
  state.over = over; let hang = 0; if (over >= 0) { const x = state.tip - duct.holes[over].a; hang = Math.min(1.2, SAG * (state.carrying ? LOAD : 1) * x * x / (body.stiff * Math.max(0.05, state.air) ** 1.5)); }
  state.droop += (hang - state.droop) * (1 - Math.exp(-STEP / (over >= 0 ? 0.2 : 0.06)));

  // Air. (At the little robot nothing swells: whoever still holds on there has made no mistake.)
  let stuck = null; if (pinch >= 0) stuck = 'pinch'; else if (act === 'reel' && state.kinked) stuck = 'kink';
  const plugged = act === 'grow' && state.phase !== 'in'; // folded in round the little robot the tip cannot grow: on the way out this only blows the body up
  let push = 0;
  if (act === 'grow') push = stuck || plugged ? 0 : body.grow * (0.8 + 0.4 * state.air) * clamp((state.air - FIRM[0]) / (FIRM[1] - FIRM[0]), 0, 1); else if (act === 'reel') push = stuck ? 0 : -body.reel;

  // The way.
  if (state.back !== null) { const gap = state.back - state.tip, most = Math.max(4, Math.abs(gap) / 0.5) * STEP; state.tip += clamp(gap, -most, most); state.speed = clamp(gap, -most, most) / STEP; if (Math.abs(gap) <= most) state.back = null; }
  else {
    state.speed += (push - state.speed) * (1 - Math.exp(-STEP / (push === 0 ? 0.05 : 0.09))); if (stuck === 'pinch') state.speed *= 0.8; if (push === 0 && Math.abs(state.speed) < 0.02) state.speed = 0;
    let next = state.tip + state.speed * STEP;
    for (let i = 0; i < gates.length; i++) { // jaws and doors that are shut hold the tip up; the rest is dealt with below
      const g = gates[i], live = state.gates[i]; if (!live.blocked || g.kind === 'fan' || g.kind === 'steam' || g.kind === 'shutter') continue;
      if (state.tip <= g.a && next > g.a) { next = g.a; if (act === 'grow') stuck = 'shut'; } else if (state.tip >= g.b + SIZE.nose && next < g.b + SIZE.nose) { next = g.b + SIZE.nose; if (act === 'reel') stuck = 'shut'; }
    }
    if (over >= 0 && state.droop > LIP) { const h = duct.holes[over]; // too low for the edge
      if (state.phase === 'in' && next >= h.b - 0.02) { next = Math.min(next, h.b - 0.02); if (act === 'grow') stuck = 'lip'; } else if (state.phase === 'out') { next = state.tip; stuck = 'lip'; }
    }
    if (state.phase !== 'in') next = Math.min(next, state.roof.s - 0.1);
    state.tip = clamp(next, 0, state.length); if (stuck) state.speed = 0;
    if (state.phase === 'in' && state.droop > FOLD) { state.hits += 1; lose(state, COST.fold); state.stun = STUN; state.back = clearBefore(duct, duct.holes[over].a, 0.3); tell(state, 'hit', { by: 'fold', hole: over, seconds: COST.fold, to: state.back }); }
  }
  if (stuck !== state.stuck && stuck && stuck !== 'pinch') tell(state, 'stuck', { by: stuck }); state.stuck = stuck;

  const had = state.air; if (act === 'grow' && state.phase !== 'touch') state.air += FILL * (stuck || plugged ? PUMP : 1) * STEP; else if (act === 'reel') state.air -= DRAIN * STEP; else rest(state);
  state.air += WARM * warm * STEP; if (state.air > CREAK && state.air > had) state.air = Math.max(had, Math.min(state.air, Math.max(CREAK, had) + HURRY * STEP));
  if (state.air >= 1) { if (state.stun > 0) state.air = 0.99; else burst(state); } state.air = clamp(state.air, 0, 1);
  const creak = clamp((state.air - CREAK) / (1 - CREAK), 0, 1); if (creak > 0 && state.creak === 0) tell(state, 'creak', {}); state.creak = creak; state.slack = clamp((STRAIGHT + body.kink - state.air) / (STRAIGHT - KINK), 0, 1);
  if (!state.kinked && act === 'reel' && state.air < KINK + body.kink) { state.kinked = true; tell(state, 'kink', {}); } else if (state.kinked && state.air > STRAIGHT + body.kink) state.kinked = false;

  passes(state, duct, before);
  // At the little robot.
  if (state.phase === 'in' && state.tip >= state.length - 1e-6) { state.phase = 'touch'; state.beat.at = time + BEAT.first; tell(state, 'touch', { s: state.length }); }
  if (state.phase === 'touch') { state.tip = state.length; state.speed = 0; if (act === 'reel') state.taking += STEP / 0.3; if (state.taking >= 1) { state.taking = 1; state.phase = 'out'; state.carrying = true; state.clean = true; pay(state, POINTS.grab); tell(state, 'grab', { points: POINTS.grab }); } }
  if (state.phase === 'out' && state.turn < 1) state.turn = Math.min(1, state.turn + STEP / TURN);
  glance(state, duct); wanted(state, duct, body);
  if (state.phase === 'out' && state.tip <= 0) { pay(state, POINTS.out + Math.floor(state.left) * POINTS.second); return finish(state, 'out'); }
  if (state.left <= 0) finish(state, 'time');
}
function rest(state) { state.air += (REST - state.air) * (1 - Math.exp(-STEP / (state.air > REST ? FALLS : COMES))); }
function finish(state, how) { state.done = true; state.ended = how; state.phase = 'done'; state.speed = 0; state.score = Math.round(state.score); tell(state, how === 'out' ? 'home' : 'lost', { by: how }); }

// What the tip has just met or got past.
function passes(state, duct, before) {
  const inwards = state.phase === 'in', { tip } = state;
  if (state.back === null) for (let i = 1; i < duct.gates.length; i++) {
    const g = duct.gates[i], live = state.gates[i];
    if (tip > g.a && tip < g.b + SIZE.nose && live.blocked && !(inwards ? tip <= g.a : false)) { if (state.phase === 'in' || state.phase === 'out') knock(state, duct, i); return; }
    const past = inwards ? before < g.b + SIZE.nose && tip >= g.b + SIZE.nose : state.phase === 'out' && before > g.a && tip <= g.a;
    if (past && live.toShut < CLOSE[g.kind]) closeCall(state, live, g.kind, g.a);
  }
  if (state.phase === 'out') {
    const shutter = duct.gates[0], live = state.gates[0]; if (before > shutter.a && tip <= shutter.a) { if (live.mode < 4) closeCall(state, live, 'shutter', shutter.a, POINTS.dash); }
    const { roof, beat } = state; if (before > roof.next && tip <= roof.next && beat.at - state.time < CLOSE.roof && beat.n > 1 && state.dared < ROOF.dares) { state.dared += 1; live.near &= ~2; const keep = live.near; closeCall(state, live, 'roof', roof.next); live.near = keep; }
  }
  for (let i = 0; i < duct.holes.length; i++) { const h = duct.holes[i], live = state.holes[i];
    if (inwards && before < h.b && tip >= h.b) { if (h.weak ? live.gone || CRACK - live.crack < CLOSE.floor : state.droop > 0.55 * LIP) closeCall(state, live, h.weak ? 'floor' : 'gap', h.b); else if (!h.weak) tell(state, 'land', { hole: i, s: h.b }); }
  }
  const done = inwards ? duct.pieces[state.pieceIn] : duct.pieces[state.pieceOut]; if (!done) return;
  if (inwards ? tip >= done.to : state.phase === 'out' && tip <= done.from) {
    if (inwards) { state.pieceIn += 1; state.check = done.to; } else state.pieceOut -= 1;
    pay(state, POINTS.piece, true); tell(state, 'piece', { piece: done.index, points: POINTS.piece * state.many, many: state.many }); if (state.clean) state.many = Math.min(POINTS.most, state.many + 1); state.clean = true;
  }
  state.reach = Math.max(state.reach, tip);
}

// What the small second view shows: the thing that holds the body, if the big picture does not show it; on the way out the roof, when it is close. For at least 0.9 s.
function glance(state, duct) {
  const { look, pinch, roof } = state, out = state.phase === 'out'; let kind = null, gate = -1;
  if (pinch > 0 && (out ? state.tip - duct.gates[pinch].b > 5 : true) && state.held > 0.25) { kind = 'pinch'; gate = pinch; } else if (out && state.turn >= 1 && state.beat.n > 1 && roof.s - state.tip < 5) kind = 'roof';
  state.held = pinch > 0 && state.act !== 'rest' ? state.held + STEP : 0;
  if (kind === look.kind && gate === look.gate) return; if (look.kind && state.time - look.since < 0.9) return; look.kind = kind; look.gate = gate; look.since = state.time;
}
// The good range of the air right now, for the gauge: enough for what lies on the body and for the gap ahead, not so much that it creaks (a soft body must, now and then).
// On the way out what closes on the beat opens by itself after BEAT.shut; blowing against it takes longer, so the range does not ask for it.
function wanted(state, duct, body) {
  const { tip } = state, out = state.phase === 'out'; let low = out ? KINK + body.kink + 0.1 : NEEDS.fan + body.needs;
  for (let i = 1; i < duct.gates.length; i++) { const g = duct.gates[i]; if (!out && g.kind !== 'steam' && state.gates[i].onBody) low = Math.max(low, NEEDS[g.kind] + body.needs + 0.03); }
  for (let i = 0; i < duct.holes.length; i++) { const h = duct.holes[i]; if (!state.holes[i].gone) continue; if (out ? tip > h.a && tip < h.b + 2.5 : tip > h.a - 2.5 && tip < h.b) low = Math.max(low, needFor(h.b - h.a, state.body, out) + 0.02); }
  if (state.gates[0].mode === 4 && tip < 2) low = NEEDS.shutter + body.needs + 0.03;
  state.want[0] = low; state.want[1] = Math.max(CREAK, low + 0.08);
}

// ended: 'out' (rescued), 'time' (the clock), 'roof' (it came down on the tip). grabbed: the little robot had been taken.
export function result(state) {
  if (!state.done) return null; const { ended, score, near, hits, bursts, body, reach, length, tip } = state;
  return { ok: ended === 'out', finished: true, ended, score: Math.round(score), seconds: state.tick * STEP, left: Math.floor(state.left), grabbed: state.carrying, share: Math.min(1, reach / length), out: clamp(1 - tip / length, 0, 1), near, hits, bursts, body };
}

// ---- what the scene draws from (see vine.md) ----
// three.js: a point (x, y, s) of the duct stands at (x, y, -s); the floor is y = 0, x to the right as one looks in.
export const VIEW = Object.freeze({ tip: 0, droop: 1, air: 2, turn: 3, taking: 4, roof: 5, gates: 6 }); // places in view(); from `gates` on two for each gate: shut, angle
export function view(state) { const list = [state.tip, state.droop, state.air, state.turn, state.taking, state.roof.s]; for (const live of state.gates) list.push(live.shut, live.angle); return list; }
// The state as drawn between two steps, from the interpolated view: give this to the functions below, so that body, camera and spool move as smoothly as the picture.
export const between = (state, list) => ({ ...state, tip: list[0], droop: list[1], air: list[2], turn: list[3], taking: list[4], roof: { ...state.roof, s: list[5] }, gates: state.gates.map((live, i) => ({ ...live, shut: list[6 + 2 * i], angle: list[7 + 2 * i] })) });
// The body at s (0..tip): y of its middle (below its own half height where it hangs), half its width and half its height.
export function bodyAt(state, s, out = {}) {
  const duct = layout(state.seed), r = SIZE.body * (0.78 + 0.27 * state.air), [a, b] = BODIES[state.body].flat; let wide = r * a, tall = r * b, low = 0; const w = wide, t = tall;
  for (let i = 0; i < duct.gates.length; i++) {
    const g = duct.gates[i], live = state.gates[i]; if (g.kind === 'steam' || s < g.a - 0.15 || s > g.b + 0.15 || !(live.onBody || (g.kind === 'shutter' && live.mode === 4)) || live.shut <= 0) continue;
    const edge = clamp(Math.min(s - g.a + 0.15, g.b + 0.15 - s) / 0.15, 0, 1), to = live.pinched ? 0.22 : 0.8, squeeze = 1 - (1 - to) * edge * live.shut;
    if (g.kind === 'shutter') { tall = Math.min(tall, t * squeeze); wide = Math.max(wide, w * (1 + 0.3 * (1 - squeeze))); } else { wide = Math.min(wide, w * squeeze); tall = Math.max(tall, t * (1 + 0.35 * (1 - squeeze))); }
  }
  for (let i = 0; i < duct.holes.length; i++) { const h = duct.holes[i]; if (!state.holes[i].gone || s <= h.a || s >= h.b) continue; if (state.over === i) { const u = (s - h.a) / Math.max(0.05, state.tip - h.a); low = -state.droop * u * u; } else { const u = (s - h.a) / (h.b - h.a); low = -0.32 * u * (1 - u) * (1.25 - state.air) / Math.sqrt(BODIES[state.body].stiff); } }
  out.y = tall + low; out.wide = wide; out.tall = tall; return out;
}
// How far a gate stands open as drawn; what closes stops on the body. press: half the way between the jaws. door: x of its free edge (it comes from the right wall). shutter: height of its lower
// edge. fan: y of the lowest blade tip. steam: how far the jet reaches from its wall.
export function openAt(state, index) {
  const g = layout(state.seed).gates[index], live = state.gates[index], { shut } = live, on = live.onBody && state.tip > g.b ? bodyAt(state, (g.a + g.b) / 2) : null;
  if (g.kind === 'press') return Math.max(SIZE.jawOpen * (1 - shut), on ? on.wide : 0.02); if (g.kind === 'door') return Math.max(SIZE.wide * (0.5 - shut), on ? on.wide : -SIZE.wide / 2); if (g.kind === 'shutter') return Math.max(SIZE.high * (1 - shut), on ? 2 * on.tall : 0);
  if (g.kind === 'steam') return SIZE.wide * shut; const third = Math.PI * 2 / 3, off = Math.abs(live.angle - third * Math.round(live.angle / third)); return Math.max(SIZE.hub - SIZE.blade * Math.cos(off), on && live.blocked ? 2 * on.tall : 0);
}
export const SPOOL = 0.25;             // m, the spool as drawn; what comes off it is twice what grows, because the body runs inside itself to the tip
export const spool = (state) => 2 * state.tip / SPOOL; // rad
export const toyAt = (state) => (state.carrying ? state.tip : state.length); // where the little robot is
// What has come down lies low enough for the camera to look over: height of the rubble at s (deeper than roof.s).
export const rubble = (state, s) => clamp(0.12 + 0.55 * (s - state.roof.s), 0, 0.8);
// The camera on the tip, before any smoothing: where it stands, what it looks at, its upright angle of view in degrees. aspect: width over height of the free picture.
export function camera(state, aspect = 1.6, out = {}) {
  const tall = clamp((1.15 - aspect) / 0.45, 0, 1), back = mix(1.5, 1.75, tall), way = state.turn * state.turn * (3 - 2 * state.turn) * Math.PI, c = Math.cos(way), side = Math.sin(way);
  out.x = 0.42 * side; out.y = 1.3 + 0.12 * side; out.s = state.tip - back * c;
  out.tx = 0; out.ty = 0.1; out.ts = state.tip + mix(1.25, 1.75, tall) * c; out.fov = mix(52, 66, tall); return out;
}
// The small second view: what holds the body behind the tip, or on the way out the roof. null: put it away. It stands still beside the thing.
export function inset(state, out = {}) {
  const { look } = state; if (!look.kind) return null; out.kind = look.kind; out.gate = look.gate;
  if (look.kind === 'pinch') { const g = layout(state.seed).gates[look.gate], middle = (g.a + g.b) / 2; out.x = 0.5; out.y = 0.62; out.s = middle + (state.phase === 'in' ? 1.15 : -1.15); out.tx = -0.05; out.ty = 0.18; out.ts = middle; out.fov = 48; }
  else { out.x = -0.35; out.y = 1.15; out.s = state.tip - 1.1; out.tx = 0; out.ty = 0.55; out.ts = state.tip + 2.2; out.fov = 62; }
  return out;
}
// Is something shut, or about to be, so close before the tip that holding on would run into it?
export const shutAhead = (state) => { const { gates } = layout(state.seed); return gates.some((g, i) => g.a >= state.tip - 0.05 && g.a - state.tip < 1.6 && (state.gates[i].blocked || state.gates[i].toShut < 0.7)); };
// One to four words for somebody who does not know what to do now; '' when all is well.
export function cue(state) {
  const { phase, stuck } = state; if (phase === 'touch') return 'Now reel'; if (phase === 'done') return '';
  if (phase === 'in') return state.reach < 1.5 && state.act !== 'grow' ? 'Hold to grow' : state.creak > 0 && state.act === 'grow' ? 'Let go' : stuck === 'shut' || (stuck && shutAhead(state)) ? 'Wait' : stuck === 'pinch' || stuck === 'lip' ? 'Keep holding' : '';
  return state.act === 'grow' ? (state.creak > 0 ? 'Let go' : '') : stuck === 'lip' || (stuck === 'pinch' && state.pinch === 0) || state.kinked ? 'Pump it up' : stuck === 'pinch' ? 'Wait' : state.reach === state.tip && state.act !== 'reel' ? 'Reel' : '';
}

// ---- players ----
// One pair of hands: it sees everything `late` seconds late and reckons with that, but its feeling for the moment is off by up to `judge` seconds. margin: s it wants to spare
// before a thing closes; letGo: the air at which it stops growing (0.8 is the first creak); nerve: how often it goes although it looks too tight; dream: how often a second it
// loses the thread, for `gap` s; puff: it blows the body up before a gap with the load on the tip; beat: it lets go of the reel on the beat; low: the air at which it lets go of the reel; ear: how wrong it is about the air.
export const PLAYERS = Object.freeze({
  beginner: Object.freeze({ late: 0.32, judge: 0.4, margin: 0.2, letGo: 0.8, nerve: 0.15, dream: 0.2, gap: 0.6, puff: 0.2, beat: 0.4, low: 0.24, ear: 0.12, start: 0.9 }),
  hesitant: Object.freeze({ late: 0.36, judge: 0.3, margin: 0.32, letGo: 0.72, nerve: 0, dream: 0.2, gap: 0.9, puff: 0.4, beat: 0.8, low: 0.32, ear: 0.1, start: 1.4 }),
  reckless: Object.freeze({ late: 0.25, judge: 0.18, margin: -0.1, letGo: 0.93, nerve: 0.6, dream: 0.03, gap: 0.4, puff: 0, beat: 0, low: 0.1, ear: 0.08, start: 0.2 }),
  good: Object.freeze({ late: 0.25, judge: 0.12, margin: 0.08, letGo: 0.86, nerve: 0, dream: 0.03, gap: 0.4, puff: 1, beat: 1, low: 0.25, ear: 0.05, start: 0.2 }),
});
export function player(traits = PLAYERS.good) {
  const h = { ...PLAYERS.good, luck: 0, ...traits }, late = Math.max(1, Math.round(h.late / STEP)), acts = []; let seen = -1, resting = false, easing = false, away = 0, waited = 0, going = -1, breath = 0, lungs = 0, grows = 0, reels = 0; // grows, reels: what is decided already and not yet done
  const wobble = (state, index, n) => (chance(state.seed + 41 * index + 5 + 1013 * h.luck, n) * 2 - 1) * h.judge; // luck: another day of the same person
  // Would the tip get through this gate, going now? `reach`: s until it is in, `leave`: s until it is out.
  const clear = (state, index, reach, leave, spare) => {
    const live = state.gates[index], g = layout(state.seed).gates[index], out = state.phase === 'out', n = out ? state.beat.n : Math.floor((state.time + (g.phase || 0)) / (g.period || 3) - live.lost), off = wobble(state, index, n), brave = chance(state.seed + 977 + index + 1013 * h.luck, n) < h.nerve;
    if (live.toOpen > 0) { if (live.toOpen > 50) return false; const shutAgain = out ? state.beat.at - state.time : live.toOpen + (g.period ? g.period * (g.half ? 1 - 2 * g.half : 1) - (g.hold || 0) : 2); return reach > live.toOpen + off + 0.04 && leave < shutAgain + off - Math.min(spare, 0.3); }
    return leave + (brave ? -0.15 : spare) < live.toShut + off;
  };
  function decide(state) {
    const duct = layout(state.seed), body = BODIES[state.body], { phase, air, kinked, stuck } = state, ahead = h.late, tip = state.tip + (state.stuck || state.stun > 0 ? 0 : (grows * (phase === 'in' ? body.grow : 0) - reels * body.reel) * STEP + state.speed * 0.05);
    if (state.time < h.start) return 'rest';
    if (phase === 'touch') return 'reel'; if (phase === 'done') return 'rest';
    if (phase === 'in') {
      const v = body.grow * (0.8 + 0.4 * air), fill = air + FILL * grows * STEP;
      const over = state.over >= 0 || duct.holes.some((one, i) => tip > one.a - 0.1 && tip < one.b && (state.holes[i].gone || state.holes[i].crack >= 0));
      const limit = h.letGo + h.ear * (2 * chance(state.seed + 501 + 1013 * h.luck, lungs) - 1); // how full it feels this time
      if (resting) { breath += STEP; if (fill < limit - 0.16 || breath > 1.3) resting = false; } else if (fill > limit) { resting = true; breath = 0; lungs += 1; }
      if (over) return fill > Math.max(limit, 0.94 + h.ear * (limit - h.letGo)) ? 'rest' : 'grow';
      const hole = duct.holes.find((one, i) => tip <= one.a - 0.1 && one.a - tip < 0.45); if (hole && h.puff > 0.3 && fill + FILL * ((hole.b - tip) / v + 0.1) > 0.95) return 'rest'; // no gap with a body that is about to burst
      for (const g of duct.gates) {
        if (g.index === 0 || tip >= g.b + SIZE.nose) continue; if (g.a - tip > 3.4) break; const live = state.gates[g.index];
        if (state.tip <= g.a && tip > g.a - 0.1 && live.blocked && live.toOpen > ahead) return 'rest'; // it is shut before the tip
        if (tip > g.a - 0.02 || (going === g.index && !live.blocked && g.a - tip < 0.8 && state.speed > 0.5)) return fill > 0.96 + limit - h.letGo ? 'rest' : 'grow'; // in it, or on the way in: through
        if (g.kind === 'door' && live.mode === 1 && live.toShut < ahead + (g.b + SIZE.nose - tip) / v + 0.1 && g.a - tip > 0.5) break; // too late for this one: walk up to it
        if (g.a - tip > 0.3 + v * 0.06 && !(g.kind === 'door' && live.mode === 0 && g.a - tip < DOOR.sensor + 0.3 && g.a - tip > DOOR.sensor - 0.1 && fill > Math.max(0.52, h.letGo - 0.24))) break;
        if (g.kind === 'door') { if (live.mode === 0 && g.a - tip > 1) return 'rest'; if (live.toShut < ahead + (g.b + SIZE.nose - tip) / v + 0.1) return 'rest'; going = g.index; return 'grow'; }
        if (h.puff > 0.3 && waited < 1.2 && fill + FILL * ((g.b + SIZE.nose - tip) / v + 0.1) > h.letGo + 0.06) { waited += STEP; return 'rest'; } // breathe before it, not in it
        if (!clear(state, g.index, ahead + (g.a - tip) / v, ahead + (g.b + SIZE.nose - tip) / v + 0.1, h.margin - 0.2 * Math.max(0, waited - 1))) { waited += STEP; return 'rest'; } going = g.index; return 'grow'; // nobody waits for ever for the perfect moment
      }
      if (state.speed > 1) waited = 0; going = -1;
      return resting ? 'rest' : 'grow';
    }
    // The way out.
    const v = body.reel, low = air - DRAIN * reels * STEP, marked = state.roof.next, toBeat = state.beat.at - state.time - ahead, chased = tip > marked - 0.1;
    if (stuck === 'lip' || (stuck === 'pinch' && state.pinch === 0)) return 'grow';
    if (kinked) return h.puff > 0.5 ? 'grow' : 'rest';
    if (easing) { if (low > Math.min(0.42, h.low + 0.14)) easing = false; } else if (low < h.low) easing = true;
    const hole = duct.holes.find((one, i) => state.holes[i].gone && tip >= one.b - 0.05 && tip - one.b < 0.35), hang = state.over >= 0;
    if (hole && chance(state.seed + 311, hole.index) < h.puff && air < needFor(hole.b - hole.a, state.body, true) + 0.03) return 'grow';
    if (hang) return low < h.low && h.puff > 0.5 ? 'grow' : 'reel';
    for (let i = duct.gates.length - 1; i > 0; i--) {
      const g = duct.gates[i]; if (tip <= g.a) continue; if (tip - g.b > 3.4) break;
      if (tip < g.b + SIZE.nose || (going === 100 * state.beat.n + i && toBeat > 0)) return 'reel';
      if (tip - g.b - SIZE.nose > 0.12 + v * 0.05) break;
      if (!clear(state, i, ahead + (tip - g.b - SIZE.nose) / v, ahead + (tip - g.a) / v + 0.1, chased ? Math.min(0, h.margin) : h.margin)) return h.puff > 0.5 && air < 0.62 ? 'grow' : 'rest'; going = 100 * state.beat.n + i; return 'reel';
    }
    if (chased && toBeat < 1.1 && low > KINK + body.kink + 0.06 * Math.min(1, 2 * h.puff)) return 'reel';
    const shutter = state.gates[0]; if (tip < 3 && shutter.mode === 4) return air < NEEDS.shutter + body.needs + 0.02 && tip < 0.6 ? 'grow' : easing ? 'rest' : 'reel';
    if (h.beat > 0 && state.time - state.beat.last < BEAT.shut * h.beat && state.beat.n > 0 && air < 0.6) return h.puff > 0.5 ? 'grow' : 'rest';
    return easing ? (h.puff > 0.5 ? 'grow' : 'rest') : 'reel';
  }
  return (state) => {
    if (state.tick < seen) { acts.length = 0; resting = easing = false; away = waited = grows = reels = breath = lungs = 0; going = -1; } seen = state.tick;
    if (h.dream > 0 && state.tick % 60 === 0 && chance(state.seed + 7001 + 1013 * h.luck, state.tick) < h.dream / 2) away = Math.round(h.gap / STEP);
    const next = away > 0 ? (away -= 1, acts.length ? acts[acts.length - 1] : 'rest') : decide(state); acts.push(next); if (next === 'grow') grows += 1; else if (next === 'reel') reels += 1;
    const act = acts.length > late ? acts.shift() : 'rest'; if (acts.length >= late) { if (act === 'grow') grows -= 1; else if (act === 'reel') reels -= 1; } return { grow: act === 'grow', reel: act === 'reel' };
  };
}
// skill 0 to 1, between the beginner and somebody better than `good`.
export function bot(skill = 1, more = {}) {
  const a = PLAYERS.beginner, k = clamp(skill, 0, 1), best = { late: 0.18, judge: 0.03, margin: 0.06, letGo: 0.88, nerve: 0, dream: 0, gap: 0, puff: 1, beat: 1, low: 0.25, ear: 0.02, start: 0.1 }, traits = {};
  for (const key in best) traits[key] = mix(a[key], best[key], k); return player({ ...traits, ...more });
}
