// KEEP YOUR COOL (jacket): the climates and the road, as data, and the sums that turn a seed into a road.
// Every number is chosen for play unless it says TEXTBOOK. Nothing here is a temperature, and nothing is a result of the project.
//
// Ground: metres, plane x and y with y to the LEFT of x, z up, heading in radians counter-clockwise.
// (three.js, as ride-rider.js has it, forward +z and left +x: position (y, z, x), rotation.y = heading.)
// s counts along the middle of the road from the start; `across` is metres to the LEFT of the middle.
import { chance, clamp, mix, scatter, smooth } from './race-core.js';

// ---- the climates ----
// load   what the climate does to a body without a jacket, of the body's scale (-1 frozen .. 1 boiling) each second; plus is hot
// air    where the module's hot side comes to rest in this air when it does nothing (0 cool .. 1 overheated)
// shed   how quickly the hot side gives its heat away here, 1/s: quickly in the snow, slowly in hot air (TEXTBOOK in kind: less difference, less heat goes)
// sight  metres one sees the road's things here; the next climate is seen further than that, always (AHEAD)
export const CLIMATES = Object.freeze({
  desert: Object.freeze({ load: 0.115, air: 0.2, shed: 0.19, sight: 320 }),
  blizzard: Object.freeze({ load: -0.25, air: -0.1, shed: 0.42, sight: 120 }),
  volcano: Object.freeze({ load: 0.25, air: 0.32, shed: 0.18, sight: 220 }),
});
// The first three are always these, in this order (the owner's: from the desert into a blizzard and on to a volcano). After them the seed decides,
// but there are never three hot ones in a row, and never the same twice.
export const FIRST = Object.freeze([['desert', 460], ['blizzard', 440], ['volcano', 420]]);
export const LEG = Object.freeze([320, 320, 290, 290, 265]), LEG_VARIES = 12; // m, the climates after the first three; the last length stays: they come faster and faster
export const VARY = 0.2;           // a climate is up to so much weaker or stronger than usual, from the third on; four neighbours always make up for each other
const WEIGHTS = [-1, 1 / 3, 1, -1 / 3]; // ... so that neither the hot ones nor the cold ones among them get all the strong ones
export const FRONT = 30;           // m: so long is the way from one climate into the next
export const AHEAD = 280;          // m: from here on the next climate must be seen; 6.7 s at full speed
export const BURST = 0.8, BURST_LONG = 100, EDGE = 25; // inside a climate, from the third on: a stretch with so much more of it (`burst`), or so much less (`shelter`); m; m of fading in and out
export const LONGEST = 4300;       // m of road; nobody gets so far in the time

// ---- the road ----
export const ROAD = 4.5;           // m, half the width of the road
export const BANK = 7;             // m, here the ground rises: nobody gets further out. Between the two is the rough edge
export const SIDE = 6, PUSH = 0.16;  // m/s across the road with the steering full over; s: a bend carries the bike outwards at PUSH x speed^2 x bend, the rest of it is ridden by itself
export const NODE = 4;             // m between two nodes of the middle line
export const RAMP = Object.freeze({ long: 6, half: 1.9, angle: 6 * Math.PI / 180, rift: 26 }); // m, m, rad; m of the rift behind it
export const RAMP_HEIGHT = RAMP.long * Math.tan(RAMP.angle); // m, its upper edge
export const PASS = Object.freeze({ half: 2.1, narrow: 1.8, long: 100, short: 70, funnel: 45, steep: 35, clear: 20 }); // m, half its width, early and late; m, its length, early and late; m over which the banks come together before and after it, early and late; m before and after it in which nothing stands
const BENDS = Object.freeze({ least: 1 / 520, most: 1 / 270, long: [90, 150], ease: 35, turn: 0.55 }); // 1/m; m; m; rad the road may point away from its first direction

// What may stand on the road, by climate. `one` a rock; `two` a left and a right one; `gap` a row with one way through; `ice` a sheet one cannot steer on, with a rock behind it;
// `crack` hot cracks from one side; `jump` a ramp and a rift behind it.
export const MENU = Object.freeze({ desert: ['two', 'gap', 'one'], blizzard: ['ice', 'two', 'ice', 'gap'], volcano: ['crack', 'two', 'crack', 'gap'] });
const JUMPS = Object.freeze({ first: 2, often: 0.8 }); // the first jump is in the third climate, over a river of lava; later in so many of the climates that have no pass
const GAPS = Object.freeze([115, 105, 105, 90, 90, 76, 70, 66]); // m, about, from one thing to be steered round to the next, climate by climate
const QUIET = Object.freeze({ after: 50, before: 76 }); // m round a change of climate in which nothing asks to be steered round: there the lever has the visitor's head for itself

export function legsOf(seed) {
  const list = FIRST.map(([name, long]) => ({ name, long })); let sum = list.reduce((all, one) => all + one.long, 0);
  for (let k = 0; sum < LONGEST; k++) {
    const was = list.at(-1).name, hots = list.slice(-2).every((one) => one.name !== 'blizzard'), draw = chance(seed, 40 + k);
    const name = hots ? 'blizzard' : was === 'blizzard' ? (draw < 0.42 ? 'desert' : 'volcano') : draw < 0.45 ? 'blizzard' : was === 'desert' ? 'volcano' : 'desert';
    const long = Math.round(LEG[Math.min(k, LEG.length - 1)] + LEG_VARIES * scatter(seed, 80 + k)); list.push({ name, long }); sum += long;
  }
  let from = 0; const turn = Math.floor(4 * chance(seed, 299)), coin = Math.floor(4 * chance(seed, 298));
  return list.map(({ name, long }, index) => {
    const after = index > 2 && name !== 'blizzard' && list[index - 1].name !== 'blizzard', weight = index < 2 ? 0 : after ? (name === 'volcano' ? 1 : -1) : WEIGHTS[(index + turn) % 4]; // from hot to hot the two differ as much as they can
    const leg = { index, name, from, to: from + long, long, strength: 1 + VARY * weight, burst: null };
    if (index >= 2) { const middle = from + long * mix(0.45, 0.56, chance(seed, 600 + index)); leg.burst = { kind: ((index + coin) >> 1) % 2 ? 'burst' : 'shelter', from: Math.round(middle - BURST_LONG / 2), to: Math.round(middle + BURST_LONG / 2) }; }
    from += long; return leg;
  });
}
const inside = (s, from, to) => smooth((s - from) / EDGE) * (1 - smooth((s - to + EDGE) / EDGE)); // 0..1, how much of a stretch is there

// ---- what stands on it ----
// Every thing: { index, kind, s (m, where it begins), long, ... }
//   rock     { across, radius }             a touch is a fall
//   ice      { from, to }                   across from .. to: there one goes on as one came
//   crack    { from, to, half }             a hot crack from (s, from) to (s + long, to), 2 half wide
//   ramp     { across, half }               s to s + long; its upper edge is at s + long
//   rift     { }                            over the whole width: flown over, or ridden through slowly
//   pass     { across, half, funnel }       the banks come together, so that 2 half metres are left round `across`
//   battery  { across }
function thingsOf(seed, legs) {
  const list = []; let n = 1000; const draw = () => chance(seed, n++), side = () => (draw() < 0.5 ? 1 : -1), put = (kind, s, long, more) => list.push({ kind, s: Math.round(10 * s) / 10, long, ...more });
  const rock = (s, across, radius = mix(0.55, 0.8, draw())) => put('rock', s, 2 * radius, { across: clamp(across, -4.2, 4.2), radius });
  for (const leg of legs) {
    const { index, name, burst } = leg, wild = index > 2, a = leg.from + (index ? QUIET.after : 190), b = leg.to - QUIET.before, slots = Math.max(1, Math.round((b - a) / GAPS[Math.min(index, GAPS.length - 1)]));
    const at = Array.from({ length: slots + 1 }, (_, k) => a + (b - a) * k / slots), middle = burst ? (burst.from + burst.to) / 2 : -1, own = burst ? at.reduce((best, s, k) => (Math.abs(s - middle) < Math.abs(at[best] - middle) ? k : best), 0) : -1;
    const jumps = index === JUMPS.first || (wild && draw() < JUMPS.often && burst.kind === 'burst'), free = at.map((_, k) => k).filter((k) => k !== own), jump = jumps ? free[index === JUMPS.first ? 0 : Math.floor(free.length * draw())] : -1, menu = MENU[name], first = Math.floor(menu.length * draw());
    const prize = !index ? free.at(-1) : burst?.kind === 'burst' ? own : free[Math.floor(free.length * draw())]; let given = false, turn = side();
    const battery = (s, across) => { if (!given) put('battery', s, 0.5, { across: clamp(across, -3.6, 3.6) }); given = true; };
    if (!index) { put('battery', 72, 0.5, { across: 1.7 * side() }); } // the first one, a little beside the way: one is there after four seconds
    at.forEach((s, k) => {
      const has = k === prize; turn = -turn;
      if (k === own) {
        if (burst.kind === 'shelter') { const across = 1.4 * turn * draw(); const long = wild ? PASS.short : PASS.long; put('pass', middle - long / 2, long, { across, half: wild ? PASS.narrow : PASS.half, funnel: wild ? PASS.steep : PASS.funnel }); if (has) battery(middle, across); } else battery(middle + 8, 2.6 * turn);
        return;
      }
      if (k === jump) { const across = 2.1 * turn * draw(); put('ramp', s, RAMP.long, { across, half: RAMP.half }); put('rift', s + RAMP.long + 1, RAMP.rift, {}); if (has) battery(s + 48, across + 1.2 * side()); return; }
      const what = index ? menu[(first + k) % menu.length] : k ? 'two' : 'one';
      if (what === 'one') { const across = 0.9 * turn * draw(); rock(s, across, 0.75); if (has) battery(s + 6, across - 2.1 * turn); }
      else if (what === 'two') { const c = mix(0.5, 1.7, draw()); rock(s - 8, c * turn); if (wild) rock(s - 8, (c + 2.4) * turn); rock(s + 26, -c * turn); if (has) battery(s + 26, (2.4 - c) * turn); }
      else if (what === 'gap') { const gap = 2.7 * turn * mix(0.35, 1, draw()); for (const place of [-4, -2.3, -0.6, 1.1, 2.8, 4.2]) if (Math.abs(place - gap) > 1.95) rock(s + 3 * draw(), place, 0.78); if (has) battery(s + 9, gap); }
      else if (what === 'ice') { const edge = mix(0.2, 1.5, draw()) * turn, wide = -4.5 * turn; put('ice', s - 16, 30, { from: Math.min(edge, wide), to: Math.max(edge, wide) }); rock(s + 24, edge - 1.9 * turn); if (wild) rock(s + 24, edge - 4.1 * turn); if (has) battery(s + 4, edge - 0.9 * turn); }
      else { const reach = mix(0.4, 1.6, draw()) * turn; put('crack', s - 12, 24, { from: -4.5 * turn, to: reach, half: 0.45 }); if (wild && k < slots) put('crack', s + 38, 18, { from: 4.5 * turn, to: reach - 0.5 * turn, half: 0.45 }); if (has) battery(s + 12, reach + 1.5 * turn); }
    });
  }
  const passes = list.filter((one) => one.kind === 'pass'), clear = (one) => { // at a pass the banks are enough to steer round, and nothing stands inside them
    if (!['rock', 'ice', 'crack'].includes(one.kind)) return true; if (passes.some((pass) => one.s + one.long > pass.s - PASS.clear && one.s < pass.s + pass.long + PASS.clear)) return false;
    const [right, left] = banksAt({ things: passes }, one.s + one.long / 2); return one.kind === 'rock' ? one.across > right && one.across < left : left - right > 12.5;
  };
  for (const one of list) if (one.kind === 'battery') { const [right, left] = banksAt({ things: passes }, one.s); one.across = clamp(one.across, right + 1, left - 1); }
  return list.filter(clear).sort((x, y) => x.s - y.s).map((one, index) => Object.freeze({ index, ...one }));
}

// ---- the middle line ----
function lineOf(seed, legs, things) {
  const still = [...legs.slice(1).map((leg) => [leg.from - 70, leg.from + 20]), ...things.filter((one) => one.kind === 'ramp').map((one) => [one.s - 25, one.s + 75]), ...things.filter((one) => one.kind === 'pass').map((one) => [one.s - 50, one.s + 25]), [-1, 90]];
  const count = Math.ceil(LONGEST / NODE) + 1, bend = new Float64Array(count), heading = new Float64Array(count), x = new Float64Array(count), y = new Float64Array(count), z = new Float64Array(count);
  let at = 90, k = 0, points = 0; // where the road points after the bends so far
  while (at < LONGEST) {
    const long = mix(...BENDS.long, chance(seed, 3000 + 4 * k)), hand = Math.abs(points) > 0.18 ? -Math.sign(points) : chance(seed, 3001 + 4 * k) < 0.5 ? 1 : -1, sharp = mix(BENDS.least, BENDS.most, chance(seed, 3002 + 4 * k));
    const turn = Math.min(sharp * (long - BENDS.ease), BENDS.turn + Math.abs(points) * (hand * points < 0 ? 1 : -1)), real = turn / (long - BENDS.ease);
    let got = 0; for (let i = Math.ceil(at / NODE); i * NODE < at + long && i < count; i++) { const s = i * NODE; let share = smooth((s - at) / BENDS.ease) * (1 - smooth((s - at - long + BENDS.ease) / BENDS.ease)); for (const [from, to] of still) share *= 1 - smooth((s - from + 30) / 30) * (1 - smooth((s - to) / 30)); bend[i] = hand * real * share; got += bend[i] * NODE; }
    points += got; at += long + mix(20, 70, chance(seed, 3003 + 4 * k)); k += 1;
  }
  const high = (s) => 2.4 * Math.sin(s / 69 + 6 * chance(seed, 5)) + 0.7 * Math.sin(s / 29 + 6 * chance(seed, 6)), low = high(0);
  for (let i = 0; i < count; i++) { z[i] = (high(i * NODE) - low) * smooth(i * NODE / 80); if (i) { const middle = heading[i - 1] + (bend[i - 1] + bend[i]) * NODE / 4; heading[i] = heading[i - 1] + (bend[i - 1] + bend[i]) * NODE / 2; x[i] = x[i - 1] + Math.cos(middle) * NODE; y[i] = y[i - 1] + Math.sin(middle) * NODE; } }
  return { count, bend, heading, x, y, z };
}

const kept = new Map(); // the last few roads; the same seed always gives the same road
export function road(seed) {
  if (kept.has(seed)) return kept.get(seed);
  const legs = legsOf(seed), things = thingsOf(seed, legs), way = Object.freeze({ seed, length: LONGEST, legs, things, ...lineOf(seed, legs, things) });
  kept.set(seed, way); if (kept.size > 6) kept.delete(kept.keys().next().value); return way;
}
const between = (list, i, u) => list[i] + (list[i + 1] - list[i]) * u;
export function placeAt(way, s, across = 0) {
  const t = clamp(s, 0, way.length - 0.01) / NODE, i = Math.min(way.count - 2, Math.floor(t)), u = t - i, heading = between(way.heading, i, u);
  return { x: between(way.x, i, u) - Math.sin(heading) * across, y: between(way.y, i, u) + Math.cos(heading) * across, z: between(way.z, i, u), heading, pitch: Math.atan((way.z[i + 1] - way.z[i]) / NODE), bend: between(way.bend, i, u) };
}
export const bendAt = (way, s) => { const t = clamp(s, 0, way.length - 0.01) / NODE, i = Math.min(way.count - 2, Math.floor(t)); return between(way.bend, i, t - i); };
export function legAt(way, s, from = 0) { let i = from; while (i > 0 && s < way.legs[i].from) i -= 1; while (i < way.legs.length - 1 && s >= way.legs[i].to) i += 1; return i; }

// The climate at a place: its load, its air, how the hot side sheds; `change` 0..1, how far the change into this leg has come; `more` -1..1, the stretch with more or less of it.
export function climateAt(way, s, from = 0) {
  const i = legAt(way, s, from), now = way.legs[i], was = way.legs[Math.max(0, i - 1)], change = i ? smooth((s - now.from) / FRONT) : 1, a = CLIMATES[was.name], b = CLIMATES[now.name];
  const more = now.burst ? (now.burst.kind === 'burst' ? 1 : -1) * inside(s, now.burst.from, now.burst.to) : 0;
  return { index: i, change, more, load: mix(a.load * was.strength, b.load * now.strength, change) * (1 + BURST * more), air: mix(a.air, b.air, change), shed: mix(a.shed, b.shed, change) };
}
// The banks at a place: [right, left], metres across. BANK to each side, nearer at a pass.
export function banksAt(way, s) {
  let right = -BANK, left = BANK;
  for (const one of way.things) { if (one.kind !== 'pass' || s < one.s - one.funnel || s > one.s + one.long + one.funnel) continue; const u = smooth(Math.min((s - one.s + one.funnel) / one.funnel, (one.s + one.long + one.funnel - s) / one.funnel)); right = mix(right, one.across - one.half, u); left = mix(left, one.across + one.half, u); }
  return [right, left];
}
