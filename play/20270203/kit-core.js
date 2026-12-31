// STRING THEORY, the build: the rules of putting the kit guitar together against the clock. No THREE, no page, no clock, no chance of its own.
// The order in which things go on is the published one (numbers for the two pickups, letters A to E for the body). Every time, window and price of a
// mistake is chosen for play and says nothing about the project. Places, seats and ways are in kit-parts.js; kit.md explains all of it.
//
// ONE STEP'S INPUT, whatever it comes from. Leave out what there is none of.
//   at [x, y]   where mouse or thumb is, in the plane of the picture shown (lookOf: millimetres on the bench; along the slope while the leads are plugged)
//   down        mouse button or finger is down                 reach   how far from a thing counts as on it, mm (a finger more than a mouse)
//   act         Space, or the large button, held: turns what is in the hand, drives a screw, pushes a plug, plucks, strums
//   take        Enter, one step long: takes, puts, goes on     go [dx, dy]   an arrow key, one step long, as the screen shows it (right, up: +1)
//   turn        quarters, one step long (wheel, right button)
//   eye [x, y, z]  where the bench is seen from, mm (see seenAt)
//   wind        -1 to 1 while an arrow up or down is held at the keys     twist   pixels that a finger, the mouse or the wheel moved there
import { BARS, BENCH, BENCHES, IDS, KEYS as PEGS, LEADS, LEAD_IDS, LETTERS, LOOKS, NUT_X, PACKETS, PIECES, POSTS, PUSH, SADDLE, SLOPE, along, alongBack, carried, chance, deal, middle, mouthOf, restLift, sizeOf, spin } from './kit-parts.js';

export const STEP = 1 / 120;
export const TARGET = 80; //                     s: the one time to beat, 1:20 (about two in five of the simulated good players' goes reach it, no middling one: kit.md)
export const LIMIT = 600; //                     s: a bench nobody works at any more closes
export const WRONG = 3, SHIFT = 2, SNAP = 2; //  s added: a wrong grip; a plate pulled askew; a string that broke
export const CARE = Object.freeze({ loose: 2, sound: 5, height: 1, cents: 8 }); // s added at the end: each loose screw; each lead that does not carry; each end of a pickup that is off; one for each so many cents past IN_TUNE
// A screw: `p` is 0 as it stands in its hole and 1 when it is tight. TIGHT: from here on it holds; STRIPS: the thread goes. DRIVEN: it is in, if loosely.
export const STARTED = 0.16, DRIVEN = 0.45, TIGHT = 0.9, STRIPS = 1.14, TRUE = 0.04, NEW_SCREW = 0.8;
export const DRIVE = Object.freeze({ 1: 1.5, 2: 1.35, A: 0.78, B: 0.86, C: 0.62, D: 0.7, E: 0.8 }); // s from 0 to 1, by the length of the part
export const LEVEL = 0.6, NEAR = 0.055; //       a spring screw has no end stop: this is the height the little level asks for, and how near counts as level
export const IN_TUNE = 5, SLACK = 9, KEY_CENTS = 0.55, SNAPS = Object.freeze([160, 150, 140, 130, 120, 110]); // cents: near enough; play in the gears; for a pixel; where each string breaks
export const RINGS = 3.4; //                     s until a plucked string is too quiet to tune by
const SEATS = 0.34, POURS = 0.42, LEAVES = 0.3, CAMERA = 0.35, TAP = 0.3, STILL = 0.2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), mod4 = (n) => ((n % 4) + 4) % 4, tenth = (v) => Math.round(v * 10) / 10;

// ---- what has to be there first, and what is said if it is not ----
export const NEEDS = Object.freeze({
  front: [], rear: [], neck: [], guard: [['1', 'Pickup first']], bridge: [['2', 'Pickup first']], controls: [['A', 'Pickguard first']], jack: [['A', 'Pickguard first']],
  shield: [['B', 'Bridge first'], ['C', 'Controls first'], ['D', 'Jack first'], ['leads', 'Leads first']],
});
export const STEPS = Object.freeze(['1', '2', 'A', 'B', 'C', 'D', 'leads', 'E', 'neck', 'strings', 'tune']);

export function create({ seed = 1, options = {} } = {}) {
  const layout = options.layout === 'tall' ? 'tall' : 'wide', lies = deal(layout, seed);
  const state = {
    seed, layout, time: 0, steps: 0, added: 0, score: 0, started: false, done: null, events: [],
    pieces: Object.fromEntries(IDS.map((id) => [id, { ...lies.pieces[id], on: false, since: -9, ready: -9 }])),
    packets: Object.fromEntries(LETTERS.map((l) => [l, { at: lies.packets[l], open: false, ready: 0, done: false, screws: PACKETS[l].at.map(() => ({ p: 0, wait: 0, word: null, tries: 0 })) }])),
    plugs: Object.fromEntries(LEAD_IDS.map((id) => [id, { at: lies.plugs[id], home: [...lies.plugs[id]], socket: null, depth: 0 }])),
    strings: SADDLE.map((unused, k) => ({ on: false, cents: Math.round(-90 - 130 * chance(seed, 100 + k)), ring: 0, turned: 0, lash: SLACK, heard: false, left: false, broke: 0 })),
    hand: null, cursor: null, spot: null, eye: null, letter: null, screw: 0, key: 0, end: 0, redo: null, driving: false, lock: false, leave: 0, moved: -9, look: null,
    streak: 0, longest: 0, count: { wrong: 0, stripped: 0, shifted: 0, broken: 0, clean: 0 }, was: { down: false, act: false, from: null, since: 0, path: 0 }, windy: 0, still: 0, mend: null, calm: 0, left: false, // (left: the leads were left; what has not clicked by then stays silent)
  };
  if (options.guitar) { fill(state, options.guitar); if (options.all) { if (!state.mend.includes('tune')) state.mend.push('tune'); for (const one of state.strings) one.left = false; state.key = 0; } } // (all: every string is gone through once more, whether it is off or not)
  state.look = lookOf(state).name; return state;
}

// ---- where the work stands ----
export const fastened = (s, l) => (l === 'leads' ? s.left : s.packets[l].done);
const wired = (s) => ['A', 'B', 'C', 'D'].every((l) => s.packets[l].done);
export function work(s) {
  if (s.done) return 'done'; if (s.mend) return s.mend.length ? (s.mend[0] === 'leads' ? 'leads' : s.mend[0] === 'tune' ? (s.strings.every((one) => one.on) ? 'tune' : 'strings') : 'fasten') : 'ready';
  if (s.letter) return 'fasten'; if (wired(s) && !fastened(s, 'leads')) return 'leads'; if (!s.packets.E.done || !s.pieces.neck.on) return 'bench';
  if (s.strings.some((one) => !one.on)) return 'strings'; return s.strings.every((one) => one.left) ? 'ready' : 'tune';
}
// The step that the instructions name next: { step, kind: 'piece' | 'packet' | 'screws' | 'leads' | 'strings' | 'tune' | 'strum', id, name }
export function next(s) {
  const w = work(s); if (w === 'ready' || w === 'done') return { step: 'strum', kind: 'strum', id: null, name: 'Strum it' }; if (w === 'fasten') return { step: s.letter || s.mend[0], kind: 'screws', id: s.letter || s.mend[0], name: PIECES[PACKETS[s.letter || s.mend[0]].of].name };
  if (w === 'leads') return { step: 'leads', kind: 'leads', id: null, name: 'Plug the leads' }; if (w === 'strings') return { step: 'strings', kind: 'strings', id: nextString(s), name: 'Strings' }; if (w === 'tune') return { step: 'tune', kind: 'tune', id: s.key, name: 'Tune' };
  for (const step of STEPS) {
    if (step === 'leads' || step === 'strings' || step === 'tune') continue; if (step === 'neck') { if (!s.pieces.neck.on) return { step, kind: 'piece', id: 'neck', name: 'Neck' }; continue; }
    const { of } = PACKETS[step], name = PIECES[of].name; if (!s.pieces[of].on) return { step, kind: 'piece', id: of, name }; if (!s.packets[step].open) return { step, kind: 'packet', id: step, name: `Packet ${step}` };
  }
  return { step: 'neck', kind: 'piece', id: 'neck', name: 'Neck' };
}
export const stepsDone = (s) => STEPS.filter((step) => (step === 'neck' ? s.pieces.neck.on : step === 'strings' ? s.strings.every((one) => one.on) : step === 'tune' ? s.strings.every((one) => one.on && one.left) : fastened(s, step))).length;
const nextString = (s) => s.strings.findIndex((one) => !one.on);

// ---- where things are now ----
export const poseOf = (s, id) => { const own = s.pieces[id]; if (!own.on) return { at: own.at, turn: own.turn }; const { host } = PIECES[id]; if (host === 'body') return { at: middle(id), turn: 0 }; const base = poseOf(s, host); return { at: carried(middle(id), host, base), turn: base.turn }; };
export const seatOf = (s, id) => { const { host } = PIECES[id]; if (host === 'body') return { at: middle(id), turn: 0 }; const base = poseOf(s, host); return { at: carried(middle(id), host, base), turn: base.turn }; };
export const holeAt = (s, l, k) => { const { of, at } = PACKETS[l], { host } = PIECES[of], on = host === 'body' ? of : host; return on === 'body' ? at[k] : carried(at[k], on, poseOf(s, on)); };
// WHERE A SEAT IS SEEN. The bench is looked at from the side and a seat is higher than the bench, so from the eye it stands further back than it lies: up to 25 mm.
// What is in the hand is drawn on the line from the eye to its place on the bench (kit-set.js). A seat is therefore measured where the line from the eye
// through it meets the bench: what looks right is right. `eye` comes with the input; without one (tests of the rules) all is seen from straight above.
export const seenAt = (eye, [x, y], z) => { if (!eye || eye[2] < z + 10) return [x, y]; const k = (eye[2] - BENCH) / (eye[2] - z); return [eye[0] + (x - eye[0]) * k, eye[1] + (y - eye[1]) * k]; };
const raised = (s, id) => (id === 'body' || s.pieces[id].on ? 0 : restLift(id)); // (a plate on its two bars, against its own seat)
export const seatSeen = (s, id) => seenAt(s.eye, seatOf(s, id).at, PIECES[id].low + raised(s, PIECES[id].host));
export const partSeen = (s, l) => { const { of, head } = PACKETS[l]; return seenAt(s.eye, seatOf(s, of).at, head + raised(s, PIECES[of].host)); }; // the part that a packet is for
const restSeen = (s, id) => seenAt(s.eye, s.pieces[id].at, BENCH + (PIECES[id].bars ? BARS : 0));
// What the picture shows: { name, box, pitch, yaw, px, z }. The two bars are wherever the plate lies.
export function lookOf(s) {
  const all = LOOKS[s.layout], w = work(s), named = (name) => ({ name, ...all[name] });
  if (w === 'fasten') { const l = s.letter || s.mend[0], { host } = PIECES[PACKETS[l].of]; if ((l === '1' || l === '2') && !s.pieces[host].on) { const { at, turn } = s.pieces[host], [a, b] = sizeOf(host, turn), m = 18, like = l === '1' ? all.stand : all.bridge; return { ...like, name: `stand${l}`, box: [at[0] - a / 2 - m, at[1] - b / 2 - m, at[0] + a / 2 + m, at[1] + b / 2 + m], z: BENCH + BARS }; } return named(l === 'B' || l === '2' ? 'bridge' : 'guard'); }
  return named(w === 'leads' ? 'leads' : w === 'strings' ? 'strings' : w === 'tune' ? 'head' : w === 'ready' || w === 'done' ? 'whole' : 'bench');
}

// ---- mistakes and what goes well ----
const say = (s, type, more = {}) => { s.events.push({ type, ...more }); };
const well = (s) => { s.streak++; s.count.clean++; s.longest = Math.max(s.longest, s.streak); if (s.streak % 10 === 0) say(s, 'streak', { n: s.streak }); };
function wrong(s, why, price = WRONG, more = {}) { s.streak = 0; if (s.time < s.calm) return; s.calm = s.time + 0.5; s.added += price; s.count.wrong++; say(s, 'wrong', { why, price, ...more }); }
const pace = (s) => 1 + 0.012 * Math.min(15, s.streak); // a clean streak makes the driver a little faster: up to a sixth

// ---- the bench: take, turn, put ----
const things = (s) => [...IDS.filter((id) => !s.pieces[id].on).map((id) => ({ kind: 'piece', id, at: restSeen(s, id), size: sizeOf(id, s.pieces[id].turn) })), ...LETTERS.filter((l) => !s.packets[l].open).map((l) => ({ kind: 'packet', id: l, at: s.packets[l].at, size: s.layout === 'tall' ? [72.8, 54.8] : [54.8, 72.8] })), ...slack(s)];
export const slack = (s) => LETTERS.flatMap((l) => (s.packets[l].done && PACKETS[l].kind !== 'spring' ? s.packets[l].screws.map((one, k) => ({ kind: 'screw', id: l, k, at: holeAt(s, l, k), size: [6, 6], loose: one.p < TIGHT })).filter((one) => one.loose) : [])); // (screws that were left loose can be tightened at any time)
const off = (at, thing) => Math.hypot(Math.max(0, Math.abs(at[0] - thing.at[0]) - thing.size[0] / 2), Math.max(0, Math.abs(at[1] - thing.at[1]) - thing.size[1] / 2));
const under = (s, at, reach) => { let best = null, least = reach; for (const one of things(s)) { const d = off(at, one) + 0.02 * far(at, one.at); if (d < least) { least = d; best = one; } } return best; };
const refusal = (s, kind, id) => { if (kind === 'packet') return s.pieces[PACKETS[id].of].on ? null : 'Part first'; for (const [need, why] of NEEDS[id]) if (!fastened(s, need)) return why; return null; };
function take(s, thing, by, at = null) {
  if (!thing) return; const why = refusal(s, thing.kind, thing.id); if (why) { wrong(s, why, WRONG, { kind: thing.kind, id: thing.id }); return; }
  const from = thing.at; s.hand = { kind: thing.kind, id: thing.id, by, at: [...from], from: [...from], off: at ? [from[0] - at[0], from[1] - at[1]] : [0, 0], turn: thing.kind === 'piece' ? s.pieces[thing.id].turn : 0, loose: false, place: null, since: s.time };
  if (by === 'keys') { const list = places(s); s.hand.place = list.length ? list.reduce((a, b) => (far(b.at, from) < far(a.at, from) ? b : a)).id : null; } say(s, 'take', { kind: thing.kind, id: thing.id });
}
// The seats and parts that something could be put on at the moment.
export const places = (s) => (s.hand?.kind === 'packet' ? LETTERS.filter((l) => s.pieces[PACKETS[l].of].on && !s.packets[l].open).map((l) => ({ id: l, at: partSeen(s, l) })) : IDS.filter((id) => !s.pieces[id].on && (PIECES[id].host === 'body' || NEEDS[id].length === 0 || s.packets.A.done)).map((id) => ({ id, at: seatSeen(s, id) })));
export const fits = (s, id, turn) => { const by = mod4(turn - seatOf(s, id).turn); return PIECES[id].round || by === 0 || (by === 2 && PIECES[id].half); };
const reachOf = (reach) => clamp(0.8 * reach, 10, 26); // how near to its seat a piece finds its way in
function put(s, reach) { // the hand lets go
  const h = s.hand, tol = reachOf(reach);
  if (h.kind === 'packet') { const near = places(s).map((one) => ({ ...one, d: off(h.at, { at: one.at, size: sizeOf(PACKETS[one.id].of, seatOf(s, PACKETS[one.id].of).turn) }) })).sort((a, b) => a.d - b.d)[0]; if (!near || near.d > tol) return lay(s, true); if (near.id !== h.id) { const own = places(s).find((one) => one.id === h.id), size = sizeOf(PACKETS[h.id].of, seatOf(s, PACKETS[h.id].of).turn); if (!own || off(h.at, { at: own.at, size }) > tol) { wrong(s, 'Wrong packet', WRONG, { kind: 'packet', id: h.id }); return lay(s); } } return pour(s, h.id); }
  const seat = seatOf(s, h.id), d = far(h.at, seatSeen(s, h.id)); if (d <= tol) { if (fits(s, h.id, h.turn)) return seated(s, h.id); h.loose = true; say(s, 'turnit', { id: h.id, why: mod4(h.turn - seat.turn) === 2 ? 'Wrong way round' : 'Turn it' }); return; }
  const other = places(s).find((one) => one.id !== h.id && far(h.at, one.at) <= tol); if (other) { wrong(s, 'Not there', WRONG, { kind: 'piece', id: h.id }); return lay(s); }
  if (d <= 2.4 * tol) { h.loose = true; say(s, 'closer', { id: h.id }); return; } lay(s, true);
}
const lay = (s, missed = false) => { say(s, 'back', { kind: s.hand.kind, id: s.hand.id, missed }); s.hand = null; }; // back to where it lay (missed: let go beside every place)
function seated(s, id) { const one = s.pieces[id]; one.on = true; one.since = s.time; one.ready = s.time + (PIECES[id].raise ? 2 : 1) * SEATS; s.hand = null; say(s, 'seat', { id }); well(s); if (!PIECES[id].fix) say(s, 'step', { id }); }
function pour(s, l) { const one = s.packets[l]; one.open = true; one.ready = Math.max(s.time, s.pieces[PACKETS[l].of].ready) + POURS; s.letter = l; s.screw = 0; s.leave = 0; s.hand = null; s.lock = true; say(s, 'pour', { id: l }); }

function bench(s, input, edge) {
  const reach = input.reach || 14, { at } = input;
  if (s.redo) { if (input.down && at) { turnScrew(s, s.redo.id, s.redo.k, true); return; } turnScrew(s, s.redo.id, s.redo.k, false); s.redo = null; return; }
  if (!s.hand) {
    if (input.go || (input.take && !s.cursor)) { aim(s, things(s), input.go); return; } if (at && !input.down) { const one = under(s, at, reach); s.cursor = one ? mark(one) : null; }
    if (input.take || edge.act) { const one = things(s).find((t) => s.cursor && mark(t).key === s.cursor.key); if (one?.kind === 'screw') { if (edge.act) s.redo = { id: one.id, k: one.k }; } else if (input.take) take(s, one, 'keys'); }
    else if (edge.down && at) { const one = under(s, at, reach); s.cursor = one ? mark(one) : null; if (one?.kind === 'screw') { s.redo = { id: one.id, k: one.k }; s.lock = false; } else take(s, one, 'hand', at); }
    return;
  }
  const h = s.hand; let turned = 0;
  if (h.by === 'keys') {
    const list = places(s); if (input.go && list.length) { const here = list.find((one) => one.id === h.place), way = toward(s, here ? here.at : h.at, list, input.go); if (way) h.place = way.id; }
    const goal = list.find((one) => one.id === h.place); h.over = h.kind === 'piece' && h.place === h.id; if (goal) h.at = h.at.map((v, k) => v + (goal.at[k] - v) * (1 - Math.exp(-STEP * 26))); if (edge.act) turned = 1; if (input.turn) turned = input.turn; h.turn = mod4(h.turn + turned); if (turned) say(s, 'turn', { id: h.id });
    if (input.take && goal) { h.at = [...goal.at]; if (h.kind === 'piece' && goal.id !== h.id) { wrong(s, 'Not there', WRONG, { kind: 'piece', id: h.id }); return; } put(s, 14); } return;
  }
  // mouse and thumb: what is in the hand goes with it. Let go at once (a tap), it stays in the hand; a tap on it turns it, a press elsewhere brings it there.
  if (at && (input.down || !h.loose || input.hover)) h.at = [at[0] + h.off[0], at[1] + h.off[1]];
  if (edge.down && at && h.held === false) { const mine = { at: h.shown || h.at, size: sizeOf2(h) }; h.tapped = off(at, mine) < 0.4 * reach; if (!h.tapped) { h.off = [0, 0]; h.at = [...at]; } else { h.at = [...mine.at]; h.off = [mine.at[0] - at[0], mine.at[1] - at[1]]; } h.loose = false; }
  if (edge.act || input.turn) turned = input.turn || 1;
  if (edge.up) { const quick = s.time - s.was.since < TAP && s.was.path < 0.45 * reach; if (quick && h.held !== false) { h.held = false; h.loose = true; } else if (quick && h.tapped) { turned = 1; h.loose = true; h.held = false; } else { h.held = false; put(s, reach); if (!s.hand) return; } }
  h.shown = [...h.at]; if (h.kind === 'piece') h.over = far(h.at, seatSeen(s, h.id)) <= reachOf(reach); /* (let go now, it would find its seat) */ if (turned && h.kind === 'piece') { h.turn = mod4(h.turn + turned); say(s, 'turn', { id: h.id }); if (!input.down && h.over && fits(s, h.id, h.turn)) seated(s, h.id); } // (it waits over its seat: turned right, it goes in)
}
const sizeOf2 = (h) => (h.kind === 'piece' ? sizeOf(h.id, h.turn) : [55, 73]);
const mark = (one) => ({ kind: one.kind, id: one.id, k: one.k, key: `${one.kind}:${one.id}:${one.k ?? ''}` });
// Arrow keys: the nearest thing in that direction of the screen.
function toward(s, from, list, [gx, gy]) { const { right, up } = BENCHES[s.layout], way = [right[0] * gx + up[0] * gy, right[1] * gx + up[1] * gy]; let best = null, least = Infinity; for (const one of list) { const dx = one.at[0] - from[0], dy = one.at[1] - from[1], a = dx * way[0] + dy * way[1], b = Math.abs(dx * way[1] - dy * way[0]); if (a < 4 || b > 2.2 * a + 20) continue; if (a + 1.7 * b < least) { least = a + 1.7 * b; best = one; } } return best; }
// The first press points at what the step asks for, so that it is plain what is chosen; after that one goes on from where one was.
function aim(s, list, go) {
  const here = list.find((one) => s.cursor && mark(one).key === s.cursor.key), n = next(s), close = (at) => list.reduce((a, b) => (far(b.at, at) < far(a.at, at) ? b : a), list[0]);
  const one = here ? toward(s, here.at, list, go) : s.spot ? close(s.spot) : list.find((a) => a.kind === n.kind && a.id === n.id) || close([90, -60]); if (one) { s.cursor = mark(one); s.spot = [...one.at]; }
}

// ---- screws, spring screws, the nut ----
function turnScrew(s, l, k, driving) {
  const one = s.packets[l].screws[k], spring = PACKETS[l].kind === 'spring'; if (!driving) { if (s.driving) { s.driving = false; if (!s.lock) judge(s, l, k); } s.lock = false; return; }
  if (s.lock || s.time < one.wait) return; if (!s.driving) { s.driving = true; one.way = spring && one.p > LEVEL ? -1 : 1; one.held = 0; one.tries++; say(s, 'drive', { id: l, k }); }
  one.held += STEP; one.p = Math.max(0, one.p + one.way * STEP / DRIVE[l] * pace(s) * Math.min(1, 0.35 + one.held / 0.12)); if (spring) { one.p = Math.min(1, one.p); return; }
  if (PACKETS[l].first && one.p > DRIVEN && s.packets[l].screws.some((other) => other.p < STARTED)) { one.p = 0; s.lock = true; s.driving = false; s.added += SHIFT; s.count.shifted++; s.streak = 0; say(s, 'shift', { id: l, k, why: 'Start them all first', price: SHIFT }); return; }
  if (one.p >= STRIPS) { one.p = 0; one.wait = s.time + NEW_SCREW; one.word = null; s.lock = true; s.driving = false; s.count.stripped++; s.streak = 0; say(s, 'strip', { id: l, k }); }
}
function judge(s, l, k) {
  const one = s.packets[l].screws[k], spring = PACKETS[l].kind === 'spring', more = { id: l, k, first: one.tries === 1 };
  if (spring) { const d = one.p - LEVEL; one.word = Math.abs(d) <= NEAR ? 'level' : d > 0 ? 'high' : 'low'; say(s, one.word, more); if (one.word === 'level') well(s); else s.streak = 0; }
  else if (one.p < DRIVEN) { one.word = 'started'; if (one.p >= STARTED) say(s, 'started', more); return; } else { one.word = one.p >= TIGHT ? 'tight' : 'loose'; say(s, one.word, { ...more, clean: Math.abs(one.p - 1) <= TRUE }); if (one.word === 'tight') well(s); else s.streak = 0; }
}
const wants = (s, l, k) => { const one = s.packets[l].screws[k], { kind, first } = PACKETS[l]; if (kind === 'spring') return !one.word || (one.word !== 'level' && one.tries < 2); if (first && s.packets[l].screws.some((other) => other.p < STARTED)) return one.p < STARTED; return one.p < DRIVEN; };
function fasten(s, input, edge) {
  const l = s.letter || s.mend[0], one = s.packets[l], { at: holes } = PACKETS[l], n = holes.length; if (s.time < one.ready) return;
  const pick = () => { for (let i = 0; i < n; i++) { const k = (s.screw + i) % n; if (wants(s, l, k) || (s.mend && soft(s, l, k))) return k; } return -1; };
  if (!s.driving) {
    if (s.mend && !input.act && !soft(s, l, s.screw)) s.screw = Math.max(0, pick()); // (putting it right: only what is not right yet)
    if (input.go) { const list = holes.map((unused, k) => ({ k, at: holeAt(s, l, k) })), to = toward(s, list[s.screw].at, list, input.go); if (to) s.screw = to.k; }
    if (edge.down && input.at) { let least = 1.6 * (input.reach || 6); for (let k = 0; k < n; k++) { const d = far(input.at, holeAt(s, l, k)); if (d < least && (wants(s, l, k) || (one.screws[k].p >= DRIVEN && soft(s, l, k)))) { least = d; s.screw = k; } } s.lock = false; } // (a press on a screw chooses it; a press anywhere else drives the one that is chosen)
    if (edge.act) s.lock = false;
  }
  const hold = Boolean(input.act || (input.down && input.at)), before = s.driving; turnScrew(s, l, s.screw, hold); if (hold) s.leave = 0;
  if (before && !s.driving && !hold) { const k = pick(); if (k >= 0) s.screw = k; } // (the next one by itself: whoever aims with the mouse chooses anyway)
  if (hold || s.driving) return; if (pick() >= 0) { s.leave = 0; return; } if (!s.leave) s.leave = s.time + LEAVES + (one.screws.some((q) => q.word === 'loose' || q.word === 'low' || q.word === 'high') ? 0.5 : 0);
  if (s.time >= s.leave) { one.done = true; s.letter = null; s.leave = 0; if (s.mend) s.mend.shift(); say(s, 'step', { id: l }); }
}
const soft = (s, l, k) => { const one = s.packets[l].screws[k]; return PACKETS[l].kind === 'spring' ? Math.abs(one.p - LEVEL) > NEAR : one.p < TIGHT; };

// ---- the leads ----
const freeSockets = (s, but) => LEAD_IDS.filter((id) => !LEAD_IDS.some((p) => p !== but && s.plugs[p].socket === id));
function leads(s, input, edge) {
  const reach = input.reach || 6, h = s.hand, tol = clamp(reach, 5, 14);
  if (!h) {
    if (input.go) { const list = LEAD_IDS.filter((id) => s.plugs[id].depth < 1 || s.mend).map((id) => ({ id, at: s.plugs[id].at })), here = list.find((one) => one.id === s.cursor?.id), one = here ? list.filter((a) => (a.at[0] - here.at[0]) * input.go[0] > 1).sort((a, b) => Math.abs(a.at[0] - here.at[0]) - Math.abs(b.at[0] - here.at[0]))[0] : list[0]; if (one) s.cursor = { kind: 'plug', id: one.id, key: one.id }; }
    if (input.act && s.pushing) { push(s, s.pushing, s.plugs[s.pushing].depth + STEP / 0.3); return; }
    const near = (at) => LEAD_IDS.map((id) => ({ id, d: far(at, s.plugs[id].at) - (s.plugs[id].socket ? 0 : 3) })).sort((a, b) => a.d - b.d)[0]; let id = null;
    if (edge.down && input.at) { const one = near(input.at); if (one.d < 1.8 * reach) id = one.id; } else if (input.take) id = s.plugs[s.cursor?.id] && (s.mend || s.plugs[s.cursor.id].depth < 1) ? s.cursor.id : LEAD_IDS.find((p) => !s.plugs[p].depth) || null;
    if (id) { const p = s.plugs[id]; s.pushing = null; s.hand = { kind: 'plug', id, by: input.take ? 'keys' : 'hand', at: [...p.at], from: [...p.at], off: input.at ? [p.at[0] - input.at[0], p.at[1] - input.at[1]] : [0, 0], base: p.socket ? p.at[0] - PUSH * p.depth : null, place: null, home: p.depth === 1, since: s.time }; if (input.take) s.hand.place = freeSockets(s, id).map((q) => ({ q, d: Math.abs(mouthOf(q)[0] - p.at[0]) })).sort((a, b) => a.d - b.d)[0].q; say(s, 'take', { kind: 'plug', id }); }
    if (!s.hand && (s.mend ? LEAD_IDS.every((p) => s.plugs[p].depth === 1 && s.plugs[p].socket === p) : LEAD_IDS.every((p) => s.plugs[p].depth > 0))) { if (!s.leave) s.leave = s.time + 0.45; if (s.time >= s.leave) { s.leave = 0; s.pushing = null; if (s.mend) s.mend.shift(); else s.left = true; say(s, 'step', { id: 'leads' }); } } else s.leave = 0; return;
  }
  const p = s.plugs[h.id];
  const enter = (socket) => { if (LEADS[socket].colour !== LEADS[h.id].colour) { wrong(s, 'Wrong color', WRONG, { kind: 'plug', id: h.id }); p.at = [...p.home]; p.socket = null; p.depth = 0; s.hand = null; return false; } p.socket = socket; return true; };
  if (h.by === 'keys') {
    if (input.go && input.go[1] < 0) { p.socket = null; p.depth = 0; p.at = [...p.home]; s.hand = null; say(s, 'back', { kind: 'plug', id: h.id }); return; } // (arrow down: out of its socket, back on the bench)
    const list = freeSockets(s, h.id); if (input.go && input.go[0]) { const x = mouthOf(h.place)[0], to = list.filter((q) => (mouthOf(q)[0] - x) * input.go[0] > 1).sort((a, b) => Math.abs(mouthOf(a)[0] - x) - Math.abs(mouthOf(b)[0] - x))[0]; if (to) h.place = to; }
    const goal = mouthOf(h.place), over = [goal[0] - 9, goal[1]]; h.at = h.at.map((v, k) => v + (over[k] - v) * (1 - Math.exp(-STEP * 26))); p.at = [...h.at]; if (input.take && s.time - h.since > STEP) { if (enter(h.place)) { p.depth = 0; p.at = [...goal]; s.pushing = h.id; s.hand = null; say(s, 'mouth', { id: h.id }); } } return;
  }
  if (input.at) h.at = [input.at[0] + h.off[0], input.at[1] + h.off[1]];
  if (p.socket === null) { p.at = [...h.at]; const q = freeSockets(s, h.id).find((one) => { const m = mouthOf(one); return Math.abs(h.at[1] - m[1]) < tol && h.at[0] > m[0] - tol && h.at[0] < m[0] + tol; }); if (q) { if (!enter(q)) return; h.base = Math.max(h.at[0], mouthOf(q)[0]); say(s, 'mouth', { id: h.id }); } }
  if (p.socket) { const d = h.at[0] - h.base; if (d < -tol - 5) { p.socket = null; p.depth = 0; } else if (h.home) { if (d < 0.5 * PUSH) h.home = false; } else if (push(s, h.id, d / PUSH)) { s.hand = null; return; } } // (one that sits already is drawn out before it can click again)
  if (edge.up) { // let go on a socket or right beside it, it meets the mouth; the push is still to be done, by hand or with the button
    if (!p.socket) { const q = freeSockets(s, h.id).map((id) => { const m = mouthOf(id); return { id, d: Math.hypot(Math.max(0, m[0] - h.at[0], h.at[0] - m[0] - 2 * PUSH), h.at[1] - m[1]) }; }).sort((a, b) => a.d - b.d)[0]; if (q && q.d < 1.6 * tol) { if (!enter(q.id)) return; push(s, h.id, 0); say(s, 'mouth', { id: h.id }); } }
    if (!p.socket) { p.at = [...p.home]; say(s, 'back', { kind: 'plug', id: h.id, missed: true }); } else if (p.depth < 1) s.pushing = h.id; s.hand = null;
  }
}
function push(s, id, depth) { const p = s.plugs[id], m = mouthOf(p.socket); p.depth = clamp(depth, 0, 1); if (p.depth >= 0.85) p.depth = 1; p.at = [m[0] + PUSH * p.depth, m[1]]; if (p.depth < 1) return false; s.pushing = null; say(s, 'click', { id, socket: p.socket }); well(s); return true; } // (short of the click it only looks plugged in: nobody says so, and its pickup stays silent)

// ---- the strings ----
const GRASP = 178; // mm: on a computer the end is taken over the body, and from there on it is where the pointer is; on a phone the thumb may be anywhere (GEAR)
export const STOPS = Object.freeze([0, NUT_X, ...POSTS.map(([x]) => x)]);
function strings(s, input, edge) {
  const k = nextString(s), h = s.hand;
  if (!h) { s.end = 0; if (edge.down && input.at && s.layout === 'wide' && input.at[0] > GRASP) say(s, 'elsewhere', { k }); else if (edge.down && input.at) s.hand = { kind: 'string', id: k, by: 'hand', from: s.layout === 'wide' ? 0 : input.at[0], at: [0, SADDLE[k][1]], since: s.time }; else if (input.take || (input.go && ahead(s, input.go) > 0)) s.hand = { kind: 'string', id: k, by: 'keys', stop: 0, at: [0, SADDLE[k][1]], since: s.time }; if (s.hand) say(s, 'take', { kind: 'string', id: k }); return; }
  if (h.by === 'keys') { if (input.go && s.time > h.since) h.stop = clamp(h.stop + ahead(s, input.go), 0, STOPS.length - 1); s.end += (STOPS[h.stop] - s.end) * (1 - Math.exp(-STEP * 24)); if (input.take && s.time > h.since) { s.end = STOPS[h.stop]; tie(s, k); } return; }
  if (input.at) { s.end = Math.max(0, along(s.layout, input.at[0] - h.from)); h.at = [s.end, input.at[1]]; } if (edge.up) tie(s, k);
}
const ahead = (s, go) => (s.layout === 'tall' ? go[1] : go[0]);
function tie(s, k) { // let go of the string's end
  const post = Math.round((s.end - POSTS[0][0]) / 25), one = s.strings[k]; s.hand = null;
  if (post === k) { one.on = true; one.left = false; one.heard = false; one.lash = SLACK; one.ring = 0; s.key = s.strings.every((q) => q.on) && one.broke ? k : 0; well(s); say(s, 'string', { k }); if (s.strings.every((q) => q.on)) say(s, 'step', { id: 'strings' }); }
  else if (post < 0) say(s, 'slipped', { k }); else wrong(s, 'Wrong post', SHIFT, { kind: 'string', id: k }); s.end = 0;
}

// ---- the keys ----
function tune(s, input, edge) {
  if (s.time - s.moved < CAMERA) return; let one = s.strings[s.key]; const reach = input.reach || 8;
  const go = (k) => { if (k === s.key || k < 0 || k > 5) return; one.left = true; s.key = k; one = s.strings[k]; s.windy = 0; s.still = 0; say(s, 'key', { k }); };
  if (input.go && input.go[0]) go(clamp(s.key + input.go[0], 0, 5)); // (left and right go from string to string on every screen; up and down turn the key)
  if (edge.down && input.at) { const near = PEGS.map((peg, k) => ({ k, d: Math.min(Math.abs(input.at[0] - peg[0]) + 0.25 * Math.max(0, POSTS[k][1] - 6 - input.at[1], input.at[1] - peg[1] - 12)) })).sort((a, b) => a.d - b.d)[0]; if (near.d < Math.min(12, reach) && near.k !== s.key) go(near.k); }
  if (edge.act || (edge.down && input.at)) { one.ring = 1; one.heard = true; say(s, 'pluck', { k: s.key, cents: one.cents }); }
  let by = 0; if (input.wind) { s.windy += STEP; by = Math.sign(input.wind) * (70 + 250 * clamp((s.windy - 0.12) / 0.5, 0, 1)) * STEP; } else s.windy = 0; if (input.twist) by += clamp(input.twist * KEY_CENTS, -7, 7);
  if (by) { one.turned += by; one.lash += by; if (one.lash > SLACK) { one.cents += one.lash - SLACK; one.lash = SLACK; } else if (one.lash < 0) { one.cents += one.lash; one.lash = 0; } s.still = 0; if (one.cents > SNAPS[s.key]) return snap(s); } else s.still += STEP;
  const good = Math.abs(one.cents) <= IN_TUNE && one.ring > 0.03; if (good && s.still >= STILL && !input.down && !one.left) { one.left = true; well(s); say(s, 'tuned', { k: s.key, cents: one.cents }); onward(s); } else if (input.take) { if (!one.left) say(s, 'left', { k: s.key, cents: one.cents }); one.left = true; if (Math.abs(one.cents) > IN_TUNE) s.streak = 0; onward(s); }
}
function onward(s) { for (let i = 1; i <= 6; i++) { const k = (s.key + i) % 6; if (!s.strings[k].left) { s.key = k; s.windy = 0; s.still = 0; say(s, 'key', { k }); return; } } if (s.mend) s.mend.shift(); say(s, 'step', { id: 'tune' }); }
function snap(s) { const k = s.key, one = s.strings[k]; one.broke++; Object.assign(one, { on: false, left: false, ring: 0, cents: Math.round(-90 - 130 * chance(s.seed, 200 + 10 * k + one.broke)) }); s.count.broken++; s.added += SNAP; s.streak = 0; s.hand = null; say(s, 'snap', { k, price: SNAP }); }

// ---- one step ----
export function step(s, input = {}) {
  s.events.length = 0; s.steps++; if (s.done) return; const down = Boolean(input.down), act = Boolean(input.act), was = s.was, edge = { down: down && !was.down, up: !down && was.down, act: act && !was.act };
  if (!s.started && (down || act || input.take || input.go || input.turn)) s.started = true;
  if (input.eye) s.eye = input.eye; const w = work(s); if (s.started && w !== 'ready' && !s.mend) s.time += STEP; else if (s.mend || w === 'ready') s.late = (s.late || 0) + STEP; if (s.mend) s.time += STEP;
  if (edge.down) { was.since = s.time; was.path = 0; was.from = input.at ? [...input.at] : null; } else if (down && was.from && input.at) was.path = Math.max(was.path, far(input.at, was.from));
  for (const one of s.strings) if (one.ring) { one.ring *= Math.exp(-STEP * 3.5 / RINGS); if (one.ring < 0.03) one.ring = 0; }
  if (s.time - s.moved >= CAMERA || w === 'ready') { // (while the picture moves on, nothing is taken by mistake)
    if (w === 'bench') bench(s, input, edge); else if (w === 'fasten') fasten(s, input, edge); else if (w === 'leads') leads(s, input, edge); else if (w === 'strings') strings(s, input, edge); else if (w === 'tune') tune(s, input, edge);
    else if (w === 'ready' && (edge.act || edge.down || input.take || s.late > 8)) { s.done = s.mend ? 'mended' : 'built'; say(s, 'strum', { guitar: guitarOf(s) }); }
  }
  const look = lookOf(s).name; if (look !== s.look) { s.look = look; s.moved = s.time; say(s, 'look', { name: look }); } was.down = down; was.act = act;
  if (s.steps * STEP >= LIMIT && !s.done) { s.done = 'closed'; s.hand = null; } s.score = Math.max(0, Math.round(6000 - 10 * total(s)));
}

// ---- what it was worth ----
export function care(s) { // what was left undone, in seconds
  const loose = LETTERS.filter((l) => PACKETS[l].kind !== 'spring').reduce((n, l) => n + (s.packets[l].done ? s.packets[l].screws.filter((one) => one.p < TIGHT).length : 0), 0), silent = s.left ? LEAD_IDS.filter((id) => s.plugs[id].depth < 1).length : 0;
  const height = ['1', '2'].reduce((n, l) => n + (s.packets[l].done ? s.packets[l].screws.filter((one) => Math.abs(one.p - LEVEL) > NEAR).length : 0), 0), tune = s.strings.reduce((n, one) => n + (one.on && one.left ? Math.min(6, Math.ceil(Math.max(0, Math.abs(one.cents) - IN_TUNE) / CARE.cents)) : 0), 0);
  return { loose, silent, height, tune, seconds: loose * CARE.loose + silent * CARE.sound + height * CARE.height + tune };
}
export const total = (s) => tenth(s.time + s.added + care(s).seconds);
export function result(s) {
  if (!s.done) return null; const left = care(s), built = s.done === 'built';
  return { ok: built || s.done === 'mended', finished: built, mended: s.done === 'mended', score: built ? Math.max(1, Math.round(6000 - 10 * total(s))) : 0, seconds: tenth(s.time), added: tenth(s.added), left, total: total(s), beaten: built && total(s) <= TARGET, count: { ...s.count }, longest: s.longest, steps: stepsDone(s), guitar: guitarOf(s) };
}
export const figure = (score) => { const t = (6000 - score) / 10, m = Math.floor(t / 60), sec = Math.floor(t % 60), d = Math.round(t * 10) % 10; return `${m}:${String(sec).padStart(2, '0')}.${d}`; }; // a score as the time it stands for

// ---- the guitar one has built ----
// What it plays like: plain data for the play to keep and to hand to its sound. cents: how far each string is off, the thick one first. lever: which pickup the
// lever's place for the bridge and for the neck really hears (null: a lead that never clicked). level, lean: how loud a pickup is (1: right) and how much louder
// under the thick strings than under the thin. out: whether anything reaches the jack at all. rattle: loose screws in the pickguard and the panel. slip: how
// far strings sink when they are struck, from loose bridge screws. crackle: a loose nut.
export function guitarOf(s) {
  const hears = (socket) => LEAD_IDS.find((id) => s.plugs[id].socket === socket && s.plugs[id].depth === 1) || null, low = (l) => s.packets[l].screws.filter((one) => one.p < TIGHT).length, h = (l, k) => Math.round(s.packets[l].screws[k].p * 100) / 100 - LEVEL; // (of the rounded height, so that a guitar that was kept is the same guitar)
 
  const loud = (d) => Math.round(100 * clamp(1 + (d < 0 ? 1.5 : 0.5) * d, 0.25, 1.15)) / 100, lean = (d) => Math.round(100 * clamp(d, -0.5, 0.5)) / 100;
  return { v: 1, cents: s.strings.map((one) => tenth(one.cents)), lever: { bridge: hears('rear'), neck: hears('front') }, out: hears('jack') === 'jack', plugs: Object.fromEntries(LEAD_IDS.map((id) => [id, [s.plugs[id].socket || id, s.plugs[id].depth === 1 ? 1 : 0]])),
    level: { front: loud((h('1', 0) + h('1', 1)) / 2), rear: loud((h('2', 0) + h('2', 1) + h('2', 2)) / 3) }, lean: { front: lean(h('1', 1) - h('1', 0)), rear: lean(h('2', 1) - (h('2', 0) + h('2', 2)) / 2) }, rattle: low('A') + low('C') + low('E'), slip: low('B') * 6, crackle: low('D') === 1,
    screws: Object.fromEntries(LETTERS.map((l) => [l, s.packets[l].screws.map((one) => Math.round(one.p * 100) / 100)])), seconds: total(s) };
}
export const soundOfKit = (g) => Object.freeze({ silent: !g.out, places: [g.lever.bridge ? [g.lever.bridge] : [], [g.lever.bridge, g.lever.neck].filter(Boolean), g.lever.neck ? [g.lever.neck] : []] }); // which pickups each place of the lever (bridge, both, neck) lets through
// What was kept is read with care: anything that is not such a guitar gives null.
export function readGuitar(text) {
  let g = text; try { if (typeof text === 'string') g = JSON.parse(text); } catch { return null; }
  const number = (v, a, b) => Number.isFinite(v) && v >= a && v <= b; if (!g || g.v !== 1 || !Array.isArray(g.cents) || g.cents.length !== 6 || !g.cents.every((c) => number(c, -400, 250)) || typeof g.plugs !== 'object' || typeof g.screws !== 'object' || !g.plugs || !g.screws) return null;
  if (!LETTERS.every((l) => Array.isArray(g.screws[l]) && g.screws[l].length === PACKETS[l].at.length && g.screws[l].every((p) => number(p, 0, STRIPS)))) return null; if (!LEAD_IDS.every((id) => Array.isArray(g.plugs[id]) && LEADS[g.plugs[id][0]]?.colour === LEADS[id].colour && [0, 1].includes(g.plugs[id][1])) || new Set(LEAD_IDS.map((id) => g.plugs[id][0])).size !== 3) return null;
  const s = create({}); fill(s, g); return { ...guitarOf(s), seconds: number(g.seconds, 0, 1200) ? g.seconds : 0 };
}
export const faults = (g) => [...(LEAD_IDS.some((id) => g.plugs[id][0] !== id || !g.plugs[id][1]) ? ['leads'] : []), ...LETTERS.filter((l) => g.screws[l].some((p) => (PACKETS[l].kind === 'spring' ? Math.abs(p - LEVEL) > NEAR : p < TIGHT))), ...(g.cents.some((c) => Math.abs(c) > IN_TUNE) ? ['tune'] : [])];
// Putting it right: options.guitar opens the bench with that guitar on it and leads through what is wrong with it, without a clock.
function fill(s, g) {
  for (const id of IDS) Object.assign(s.pieces[id], { on: true, turn: 0, at: middle(id), since: -9, ready: -9 }); for (const l of LETTERS) { s.packets[l].open = s.packets[l].done = true; s.packets[l].screws.forEach((one, k) => { one.p = g.screws[l][k]; one.word = null; }); }
  for (const id of LEAD_IDS) { const p = s.plugs[id]; p.socket = g.plugs[id][0]; p.depth = g.plugs[id][1] ? 1 : 0.4; const m = mouthOf(p.socket); p.at = [m[0] + PUSH * p.depth, m[1]]; }
  s.strings.forEach((one, k) => { one.on = true; one.cents = g.cents[k]; one.left = Math.abs(g.cents[k]) <= IN_TUNE; }); s.mend = faults(g); s.started = s.left = true; s.key = Math.max(0, s.strings.findIndex((one) => !one.left)); if (!s.mend.includes('tune')) for (const one of s.strings) one.left = true;
}

// ---- for the picture: what moves, as numbers (the frame draws between two steps) ----
export const VIEW = Object.freeze({ hand: 0, angle: 2, screws: 3, plugs: 22, end: 28, keys: 30, rings: 36, cents: 42, time: 48 }); // where each begins: hand x y, its quarters, 19 screws in the order of LETTERS, three plugs x s, the string's end x y, how far the six keys are turned (cents), six strings' ring, their cents, the time
export const view = (s) => [...(s.hand?.at || [0, 0]), s.hand?.turn || 0, ...LETTERS.flatMap((l) => s.packets[l].screws.map((one) => one.p)), ...LEAD_IDS.flatMap((id) => s.plugs[id].at), s.end, s.hand?.kind === 'string' ? s.hand.at[1] : 0, ...s.strings.map((one) => one.turned), ...s.strings.map((one) => one.ring), ...s.strings.map((one) => one.cents), s.time];

// ==== players: the one that shows the game on the start screen, and the ones it was measured with (tools/play-tests/kit-people.mjs) ====
// skill 0 a first visitor, 0.4 middling, 0.7 good, 1 the best. device: mouse, thumb (one finger, everything with it), keys. They see what a visitor sees: the
// step's name, where things lie, how far a screw, a pickup, a needle stands, that a moment late (`react`), and their hands have the spread of hands.
const table = (skill, list) => { const at = [0, 0.4, 0.7, 1], x = clamp(skill, 0, 1); let i = 0; while (i < 2 && x > at[i + 1]) i++; return list[i] + (list[i + 1] - list[i]) * (x - at[i]) / (at[i + 1] - at[i]); };
export function person({ skill = 0.7, device = 'mouse', seed = 1 } = {}) {
  const of = (...list) => table(skill, list), thumb = device === 'thumb', keyed = device === 'keys'; let dice = 1000 + 7919 * seed; const roll = () => chance(seed, dice++), normal = () => Math.sqrt(-2 * Math.log(1 - 0.999 * roll())) * Math.cos(6.2832 * roll());
  const P = { think: of(1.9, 0.7, 0.28, 0.12), seek: of(1.6, 0.6, 0.25, 0.08), slip: of(0.16, 0.06, 0.02, 0), hand: of(1.55, 1.18, 1, 0.84), blur: (thumb ? 1.7 : 1) * of(4.2, 3, 2.3, 1.7), let: of(0.08, 0.06, 0.045, 0.028), late: of(0.03, 0.01, 0, 0), knows: of(0.3, 0.85, 1, 1), half: of(0.22, 0.08, 0.02, 0), key: of(0.46, 0.33, 0.25, 0.19), content: of(9, 6, 5, 4.4), react: of(0.27, 0.22, 0.18, 0.15), muddle: of(0.22, 0.08, 0.02, 0), trust: of(0.1, 0.4, 0.75, 1) };
  return function* mind(first) {
    let s = first, pos = null, shown = null; const px = () => lookOf(s).px, reach = () => (thumb ? 24 : 9) / px(), rest = () => ({ reach: reach(), ...(pos && !thumb && !keyed ? { at: pos } : {}) });
    const settle = () => { const l = lookOf(s); if (shown && shown.name !== l.name && pos) { const c = (b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], a = c(shown.box), b = c(l.box); pos = pos.map((v, k) => b[k] + clamp((v - a[k]) * shown.px / l.px, -(l.box[k + 2] - l.box[k]) / 2, (l.box[k + 2] - l.box[k]) / 2)); } shown = l; pos ||= [(l.box[0] + l.box[2]) / 2, (l.box[1] + l.box[3]) / 2]; };
    const wait = function* (t, more = {}) { for (let n = Math.round(Math.max(0, t) / STEP); n > 0; n--) yield { ...rest(), ...more }; };
    const aimAt = (to, blur = 1) => to.map((v) => v + normal() * P.blur * blur / px());
    const time = (d, w) => P.hand * (thumb ? 0.1 + 0.115 * Math.log2(d / w + 1) : 0.08 + 0.115 * Math.log2(d / w + 1)); // Fitts, d and w in pixels
    const move = function* (to, w, down, more) { const from = [...pos], T = time(far(from, to) * px(), w), n = Math.max(1, Math.round(T / STEP)); for (let i = 1; i <= n; i++) { const t = i / n, e = t * t * t * (10 - 15 * t + 6 * t * t); pos = from.map((v, k) => v + (to[k] - v) * e); yield { reach: reach(), at: pos, down, ...(typeof more === 'function' ? more(i) : {}) }; } };
    const tap = function* (code, hold = 0.06) { yield { ...code }; yield* wait(hold); yield* wait(P.key * (0.85 + 0.3 * roll()) - hold); };
    const press = function* (t) { yield* wait(t, { act: true }); };
    const steer = function* (list, goal, at, act) { for (let n = 0; n < 12; n++) { const here = at(), to = goal(); if (here === to || !to) return; const a = list().find((one) => one.id === here)?.at, b = list().find((one) => one.id === to).at; if (!a) { yield* tap({ go: [1, 0] }); continue; } let best = null, least = Infinity; for (const go of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const way = toward(s, a, list(), go); if (way) { const d = far(way.at, b); if (d < least) { least = d; best = go; } } } if (!best || (n > 6 && roll() < 0.4)) best = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(roll() * 4)]; yield* tap({ go: best }); } };
    const quarters = (id, turn) => { for (let n = 0; n < 4; n++) if (fits(s, id, turn + n)) return n; return 0; };
    // one thing from the bench to its place
    const bring = function* (kind, id) {
      const thing = () => things(s).find((one) => one.kind === kind && one.id === id), goal = () => (kind === 'piece' ? seatSeen(s, id) : partSeen(s, id));
      if (keyed) {
        { const key = `${kind}:${id}:`; yield* steer(() => things(s).map((one) => ({ id: mark(one).key, at: one.at })), () => key, () => s.cursor?.key); yield* tap({ take: true }); } if (!s.hand) return; ({ kind, id } = s.hand); // (whatever it was that one took)
        yield* steer(() => places(s), () => id, () => s.hand?.place); if (kind === 'piece') { let n = quarters(id, s.hand.turn); if (roll() < P.muddle) n = (n + 1) % 4; for (; n > 0; n--) { yield* press(0.05); yield* wait(P.key * 0.8); } } yield* tap({ take: true }); for (let n = 0; s.hand && n < 4; n++) { yield* wait(P.react + P.think * 0.5); if (kind === 'piece' && s.hand.place === id) { yield* press(0.05); yield* wait(P.key); } else yield* steer(() => places(s), () => id, () => s.hand?.place); yield* tap({ take: true }); } return;
      }
      const t = thing(); if (!t) return; yield* move(aimAt(t.at), Math.max(18, Math.min(...t.size) * px()), false); yield* wait(0.05, { at: pos, down: true }); if (!s.hand) { yield* wait(P.react); return; }
      let n = kind === 'piece' ? quarters(id, s.hand.turn) : 0; if (n && roll() < P.muddle) n = (n + 1) % 4; const grip = () => goal().map((v, k) => v - (s.hand ? s.hand.off[k] : 0));
      const each = Math.round(P.key * 1.05 / STEP); let given = 0; const wheel = (i) => (!thumb && given < n && i % each === each - 1 ? (given++, { turn: 1 }) : {});
      yield* move(aimAt(grip()), 1.6 * reachOf(reach()) * px(), true, wheel); while (s.hand && given < n && !thumb) { yield* wait(P.key, { at: pos, down: true }); given++; yield { reach: reach(), at: pos, down: true, turn: 1 }; } yield* wait(P.key * 0.3, { at: pos, down: true }); yield* wait(0.05, { at: pos });
      for (let tries = 0; s.hand && tries < 7; tries++) { // it hangs over its seat: turned wrong (thumb: turned here by taps on it), or not near enough
        yield* wait(kind === 'piece' && thumb && tries < n ? P.key * 0.6 : P.react + P.think * 0.4); if (!s.hand) break; const d = far(s.hand.at, goal()); if (kind === 'piece' && !fits(s, id, s.hand.turn)) { if (d > reachOf(reach())) { yield* move(aimAt(s.hand.at), 30, false); yield* move(aimAt(goal()), 20, true); yield* wait(0.04, { at: pos }); } else { yield* press(0.05); yield* wait(0.05); } } else { if (d > reachOf(reach())) { yield* move(aimAt(s.hand.at), 30, false); yield* move(aimAt(goal()), 20, true); } yield* wait(0.04, { at: pos }); }
      }
    };
    const drive = function* () { // whatever screw the rules have chosen, or the one that is aimed at
      const l = s.letter || s.mend[0], pack = PACKETS[l], one = () => s.packets[l].screws; const k = one().findIndex((q, i) => wants(s, l, i) || (s.mend && soft(s, l, i))); if (k < 0) { yield* wait(0.05); return; }
      if (!keyed && !thumb) { const to = holeAt(s, l, k); if (s.screw !== k || roll() > P.trust) { if (far(pos, to) * px() > 14) yield* move(aimAt(to), 16, false); } else yield* wait(P.key * 0.7); } else if (thumb && s.screw !== k) { yield* move(aimAt(holeAt(s, l, k)), 30, false); } else yield* wait(P.key * 0.55); while (s.time < one()[k].wait) yield* wait(0.03);
      const screw = one()[k], spring = pack.kind === 'spring', starts = pack.first && one().some((q) => q.p < STARTED) && (roll() < P.knows || s.count.shifted > 0), rate = pace(s) / DRIVE[l], goal = spring ? LEVEL : starts ? 0.28 : 1.02, way = spring && screw.p > LEVEL ? -1 : 1;
      const T = Math.abs(goal - screw.p) / rate + 0.045 + P.late + normal() * P.let * (spring ? 0.95 : 1), more = keyed || (thumb && s.screw === k) ? { act: true } : { at: pos, down: true }; void way; yield* wait(Math.max(0.04, T), more); yield* wait(0.03);
    };
    const plug = function* () {
      const open = LEAD_IDS.filter((q) => (s.mend ? s.plugs[q].depth < 1 || s.plugs[q].socket !== q : !s.plugs[q].depth)), id = (s.mend && open.find((q) => freeSockets(s, q).includes(q))) || open[0]; if (!id) { yield* wait(0.05); return; }
      if (s.mend && !freeSockets(s, id).includes(id)) { // the two yellow ones are swapped: one has to come out first
        if (keyed) { yield* pick(id); yield* tap({ take: true }); yield* tap({ go: [0, -1] }); return; } yield* move(aimAt(s.plugs[id].at, 0.8), 22, false); yield* wait(0.05, { at: pos, down: true }); yield* move([pos[0] - 25, pos[1] - 20], 40, true); yield* wait(0.05, { at: pos }); return;
      } const socket = !s.mend && roll() < P.slip && id !== 'jack' ? (id === 'front' ? 'rear' : 'front') : id, half = roll() < P.half && !s.mend, free = freeSockets(s, id).includes(socket) ? socket : freeSockets(s, id)[0]; yield* wait(P.think * 0.6);
      if (keyed) { yield* pick(id); yield* tap({ take: true }); for (let n = 0; s.hand && s.hand.place !== free && n < 4; n++) yield* tap({ go: [mouthOf(free)[0] > mouthOf(s.hand.place)[0] ? 1 : -1, 0] }); yield* tap({ take: true }); if (s.pushing) yield* wait(half ? 0.12 : 0.36 + 0.05 * P.hand, { act: true }); yield* wait(0.05); return; }
      yield* move(aimAt(s.plugs[id].at, 0.8), 22, false); yield* wait(0.05, { at: pos, down: true }); if (!s.hand) { yield* wait(0.05, { at: pos }); return; } const gone = () => s.hand?.off || [0, 0], m = mouthOf(free), to = [m[0] - gone()[0], m[1] - gone()[1]]; yield* move(aimAt([to[0] - 1.5, to[1]], 0.7), 24, true); if (s.hand && !s.plugs[id].socket) yield* move(to, 14, true); if (s.hand) yield* move([to[0] + PUSH * (half ? 0.6 : 1.3), pos[1]], 26, true); for (let n = 0; s.hand && !half && n < 5; n++) { yield* wait(P.react * 0.6, { at: pos, down: true }); yield* move([pos[0] + 0.7 * PUSH, pos[1]], 26, true); } yield* wait(0.05, { at: pos });
    };
    const pick = function* (id) { for (let n = 0; s.cursor?.id !== id && n < 4; n++) { const x = s.plugs[s.cursor?.id]?.at[0]; yield* tap({ go: [x === undefined || s.plugs[id].at[0] > x ? 1 : -1, 0] }); } };
    const string = function* () {
      const k = nextString(s); if (k < 0) { yield* wait(0.05); return; } yield* wait(P.think * 0.35); const miss = roll() < P.slip * 0.5 && k < 5 ? 1 : 0;
      if (keyed) { yield* tap({ take: true }); const go = s.layout === 'tall' ? [0, 1] : [1, 0]; for (let n = 0; n < k + 2 + miss; n++) { yield { go }; yield* wait(Math.max(0.09, P.key * 0.62)); } yield* tap({ take: true }); return; }
      yield* move(aimAt([s.layout === 'tall' ? 0 : 4, SADDLE[k][1]]), 26, false); yield* wait(0.05, { at: pos, down: true }); const from = s.layout === 'wide' ? 0 : pos[0], to = POSTS[k + miss][0]; yield* move(aimAt([from + alongBack(s.layout, to), s.layout === 'tall' ? pos[1] : POSTS[k][1]], 0.9), 20 * px() * (s.layout === 'tall' ? 0.8 : 1), true); if (Math.abs(s.end - to) > 9) { yield* wait(P.react, { at: pos, down: true }); yield* move(aimAt([pos[0] + to - s.end, pos[1]], 0.6), 20 * px() * 0.7, true); } yield* wait(0.05, { at: pos });
    };
    const key = function* () {
      const k = s.key; yield* wait(P.think * 0.3); const strum = function* () { if (keyed || thumb) { yield* press(0.05); yield* wait(0.05); } }; if (!keyed) yield* move(aimAt([PEGS[k][0], PEGS[k][1]]), 30, false);
      for (let turns = 0; s.key === k && work(s) === 'tune' && turns < 14; turns++) {
        const one = s.strings[k]; if (one.ring < 0.2 && keyed) yield* strum(); const seen = one.cents + normal() * 1.2; if (Math.abs(seen) <= P.content) { if (Math.abs(one.cents) <= IN_TUNE) { if (one.ring < 0.05) { yield* strum(); if (!keyed && !thumb) { yield* wait(0.04, { at: pos, down: true }); } } yield* wait(STILL + 0.05); if (s.key !== k) return; } else { yield* tap({ take: true }); return; } }
        const need = -seen + (seen < 0 ? SLACK - one.lash : -one.lash), way = Math.sign(need);
        if (keyed) { let far2 = Math.abs(need), v = 0, t = 0; while (far2 > 0 && t < 2.5) { v = 70 + 250 * clamp((t - 0.12) / 0.5, 0, 1); if (far2 < v * (0.02 + P.let * 0.5 * Math.abs(normal()))) break; far2 -= v * STEP; t += STEP; yield { wind: way }; } yield* wait(P.react + 0.04); } else {
          let left = Math.abs(need) / KEY_CENTS; const most = thumb ? 210 : 300, stroke = Math.min(left, most) * (1 + 0.055 * normal() * P.hand), T = Math.max(0.12, time(stroke, 9) * (left > most ? 0.7 : 1)), n = Math.max(2, Math.round(T / STEP)); let done = 0; yield* wait(0.03, { at: pos, down: true });
          for (let i = 1; i <= n && s.key === k; i++) { const t = i / n, e = stroke * t * t * t * (10 - 15 * t + 6 * t * t); yield { reach: reach(), at: pos, down: true, twist: way * (e - done) }; done = e; } left = 0; yield* wait(P.react * 0.7, { at: pos, down: true }); yield* wait(STILL + 0.03); } }
      if (s.key === k && work(s) === 'tune') yield* tap({ take: true });
    };
    yield* wait(0.25);
    for (;;) {
      settle(); const w = work(s); if (s.time - s.moved < CAMERA) { yield* wait(0.03); continue; } if (w === 'done') { yield {}; continue; }
      if (w === 'bench') { const n = next(s); yield* wait((P.think + (n.kind === 'piece' ? P.seek : P.seek * 0.35)) * (0.7 + 0.6 * roll())); if (roll() < P.slip) { const others = things(s).filter((one) => one.kind !== 'screw' && one.id !== n.id), one = others[Math.floor(roll() * others.length)]; if (one) { yield* bring(one.kind, one.id); if (s.hand) { yield* wait(0.1); } continue; } } yield* bring(n.kind, n.id); }
      else if (w === 'fasten') { if (s.time < s.packets[s.letter || s.mend[0]].ready) yield* wait(0.03); else yield* drive(); } else if (w === 'leads') { if (LEAD_IDS.every((id) => s.plugs[id].depth > 0) && !s.mend) yield* wait(0.05); else yield* plug(); } else if (w === 'strings') yield* string(); else if (w === 'tune') yield* key(); else { yield* wait(P.think + 0.3); yield* press(0.05); yield* wait(0.1); }
    }
  };
}
// A bot for the frame: bot(skill)(state) gives the input of the next step, and begins anew with a new state.
export const bot = (skill = 1, { device = 'mouse', seed = null } = {}) => { let of = null, run = null; return (state) => { if (of !== state) { of = state; run = person({ skill, device, seed: seed ?? state.seed })(state); } return run.next().value; }; };
