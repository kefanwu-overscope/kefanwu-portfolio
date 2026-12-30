// The five rivals of FULL THROTTLE (drive), and the driver that every car without a person has. A driver only does what a person can do: it turns the wheel, pushes and brakes.
// The car is the visitor's own (drive-car.js): the same tyres, the same motor, the same brakes, and nobody has a help. Nobody waits, nobody is moved, pushed or held by hand, and no rival knows which car is the
// visitor's: how fast they drive hangs on what they are like, on the day (seed) and on the traffic round them, and on nothing else.
// Rules only: no THREE, no DOM, no clock, no Math.random. All of it chosen for play. tools/studio-play-20270119/drive.md
import { G, chance, clamp, mix, scatter, smooth, towards } from './race-core.js';
import { CAR, STEER_MOST, STEP, againstAt, goAt, needAt, paceOf, pullAt, stopAt } from './drive-car.js';
import { TYRE, slipFor } from './drive-tyre.js';
import { HALF, headingAt, lead, read, thingAt, wrap } from './drive-track.js';

// corner, brake: the share of the car's grip each one dares to use in a bend and under the brake. launch: s after the start until its foot is down, and how far down.
// blocks: moves over once in front of a corner when somebody is close behind, then not again for half a lap.
// errs: chance of a mistake for each corner; ways: what it is then, as shares: [brakes too late and runs wide, leaves the inside open]; the rest is late back on the throttle.
// off: chance that it leaves the road once in the race and comes back over the grass, in which laps (from, to), and at how many of the three places for it, counted from the start.
export const RIVALS = Object.freeze([
  { name: 'ACE', about: 'Clean and quick', corner: 0.63, brake: 0.67, errs: 0.10, ways: [0.2, 0.4], off: [0.10, 1, 2], launch: [0.05, 1], blocks: 0.6 },
  { name: 'LATE', about: 'Brakes last of all', corner: 0.62, brake: 0.78, errs: 0.22, ways: [0.8, 0.1], off: [0.45, 0, 2], launch: [0.12, 1], blocks: 0 },
  { name: 'WALL', about: 'Guards the inside', corner: 0.54, brake: 0.57, errs: 0.12, ways: [0.1, 0.2], off: [0.15, 1, 2], launch: [0.15, 0.95], blocks: 1 },
  { name: 'SLIDE', about: 'All show, wide exits', corner: 0.47, brake: 0.50, errs: 0.22, ways: [0.4, 0.5], off: [0.4, 0, 2], launch: [0.22, 1], blocks: 0, loose: 1 },
  { name: 'ROOKIE', about: 'Careful, lifts early', corner: 0.34, brake: 0.36, errs: 0.22, ways: [0.1, 0.4], off: [0.6, 0, 0, 2], launch: [0.45, 0.75], blocks: 0 },
].map((one) => Object.freeze(one)));

const ROOM = 2.15; // m from middle to middle when two are side by side: 0.66 m of air
export const newMind = (style) => ({ corner: style.corner, brake: style.brake, offset: 0, wish: 0, guarded: -999, wrong: 0, wrongAt: -1, wild: 0, door: 0, nap: null, swing: 0, lost: 0, out: 0, hung: 0, ready: style.launch?.[0] ?? 0 });
const quant = (share) => Math.round(clamp(share, 0.3, 1.04) * 50) / 50; // few enough paces to keep them all
// Where one leaves the road: the number of the corner, counted over the laps as below, or -1.
const AWAY = ['sweeper', 'hairpin', 'last'], number = (lap, index) => (lap + 2) * 100 + index;
const awayAt = (way, seed, [share, from, to, places = 3]) => (chance(seed, 480) < share ? number(from + Math.floor(chance(seed, 481) * (to - from + 1)), way.things.findIndex((one) => one.name === AWAY[Math.floor(chance(seed, 482) * places)])) : -1);
// What a driver does now. mind: its memory (plain numbers). others: the cars near it, whoever sits in them. Returns an input for moveCar: `wheels` is the angle of the road wheels its hands go for.
export function pilot(car, way, mind, style, others = [], { seed = 1, sharp = 1 } = {}) {
  const v = Math.max(2, car.speed), thing = thingAt(way, car.s + v * 0.9), lap = Math.floor(car.s / way.length), corner = quant(mind.corner), pace = paceOf(way, corner, quant(mind.brake));
  // ---- a mistake, thrown for each corner: it brakes too late, misses the inside and has to wait for its line; or it leaves the inside open; or it is late back on the throttle
  const id = number(lap, thing.index); if (mind.wrongAt !== id) {
    mind.wrongAt = id; mind.wrong = mind.door = mind.wild = 0; if (style.off && id === awayAt(way, seed, style.off)) { mind.wild = 1; mind.wrong = Math.sqrt(1.42 / Math.max(0.4, corner)) - 1; mind.door = 9; } else if (thing.hand && chance(seed, 500 + id * 3) < (style.errs || 0) * (lap < 1 ? 1.5 : 1)) {
      const much = chance(seed, 501 + id * 3), sort = chance(seed, 502 + id * 3), [late, wide] = style.ways || [1, 0], out = lap * way.length + thing.to, long = thing.to - thing.from; // (metres driven, as car.s)
      if (sort < late) { mind.wrong = Math.sqrt(mix(1.0, 1.14, much) / Math.max(0.4, corner)) - 1; mind.door = mix(2.6, 4.0, much); mind.nap = [out - 0.55 * long, out + mix(0, 9, much)]; } else if (sort < late + wide) mind.door = mix(1.6, 2.6, much); else mind.nap = [out - 0.35 * long, out + mix(4, 14, much)];
    } }
  // ---- where to be on the road: the driving line, and beside it when there is somebody
  const edge = HALF - 0.85, look = car.s + v * 0.16, line = read(way, way.line, look), before = read(way, way.line, look - 1); const outer = edge + (mind.wild ? 4.2 : mind.wrong ? 0.9 : 0); let wish = line, low = -outer, high = outer, held = Infinity, busy = false, mirror = 0;
  for (const other of others) {
    const ahead = lead(way, car, other), aside = other.across - car.across, close = car.speed - other.speed, reach = 5.2 + Math.max(0, close) * 0.45 + Math.max(0, close) ** 2 / 15; if (other.ghost > 0) continue;
    if (ahead > 3.4 && Math.abs(aside) < 1.75 && ahead < reach) held = Math.min(held, other.speed + (ahead - 4.7) * 1.4); // too close behind it: no faster than it
    if (ahead < -3 && Math.abs(aside) < 2 && close < -0.5 && -ahead < 6 - close * 0.8) mirror = Math.max(mirror, clamp((-0.5 - close) / 4, 0, 1)); // somebody comes up fast from behind: it looks in the mirror and brakes later, or less
    if (ahead > -5 && ahead < 4.6) { const angle = other.heading - headingAt(way, other.s), drift = other.across + 0.3 * (other.speed * Math.sin(angle) + other.side * Math.cos(angle)); busy = true; if (aside > 0) high = Math.min(high, other.across - ROOM, drift - ROOM); else low = Math.max(low, other.across + ROOM, drift + ROOM); } // side by side: each keeps its half, and gives way to one that drifts over
    else if (ahead > 0 && ahead < 8 + Math.max(0, close) * 1.6 + 5 * (mind.eager ?? 1) && Math.abs(other.across - wish) < 1.9) { // in the way: round it, on the inside of the next corner if there is room
      const next = thingAt(way, car.s + 20 + v * 1.4), inside = next.hand || (car.across > 0 ? 1 : -1), room = (side) => edge - side * other.across - ROOM, now = Math.abs(aside) > 1.2 ? -Math.sign(aside) : 0, side = now && room(now) > -0.1 ? now : room(inside) > -0.1 ? inside : room(-inside) > -0.1 ? -inside : 0;
      if (side) { wish = other.across + side * (ROOM + 0.1); busy = true; } } else if (style.blocks && ahead < -3 && ahead > -6 - v * 0.35 && close < 1 && car.s - mind.guarded > way.length / 2 && !thing.hand && thingAt(way, car.s + v * 2.2).hand) { mind.guarded = car.s; mind.guard = { side: thingAt(way, car.s + v * 2.2).hand, until: car.s + v * 1.5 }; }
  }
  if (mind.guard) { if (car.s > mind.guard.until) mind.guard = null; else if (!busy) wish += mind.guard.side * 1.9 * style.blocks; } // it moves over once
  if (mind.door && !busy) wish -= thing.hand * mind.door; // the inside stands open
  if (low > high - 0.2 && busy) { if (high < HALF - 0.85) low -= 0.7; else high += 0.7; } // squeezed: it goes over the kerb rather than into the other car
  wish = low > high ? (low + high) / 2 : clamp(wish, low, high); mind.wish += (clamp(wish - line, -9, 9) - mind.wish) * (1 - Math.exp(-STEP / (busy ? 0.12 : 0.5))); mind.offset = towards(mind.offset, mind.wish, 6 * STEP);
  const reach_ = outer + 0.7, goal = clamp(line + mind.offset, -reach_, reach_), prior = clamp(before + mind.offset, -reach_, reach_); // (over the kerb when it came too fast)
  // ---- the wheel. What the line needs of the tyres a moment ahead, and a spring back to it; then the hands go to the angle at which the front tyres give that: where the front axle
  // goes, and a little more. In a slide the front axle goes the other way, so the same rule steers against it, as a driver does.
  const road = headingAt(way, car.s), angle = car.heading - road, rel = Math.atan2(Math.sin(angle), Math.cos(angle)), across = car.speed * Math.sin(angle) + car.side * Math.cos(angle), coming = car.across + across * 0.14, bend = read(way, way.lineBend, car.s + v * 0.12), w = 3.2 * sharp, arch = read(way, way.lineArch, car.s);
  let pull = v * v * bend + w * w * clamp(goal - coming, -0.42 * v / w, 0.42 * v / w) - 1.7 * w * (across - (goal - prior) * v); mind.swing += (scatter(seed, Math.floor(car.s / 10)) - mind.swing) * 0.02; pull += mind.swing * (style.shaky || 0) * 6;
  const bank = read(way, way.bank, car.s), can = pullAt(v, { arch, lean: clamp(needAt(pull, v, arch, bank), -18, 18) * Math.tan(bank) }), out = Math.sign(car.slide) * Math.max(0, Math.abs(car.slide) - 0.10), loose = smooth(Math.abs(out) / 0.08), turns = clamp(pull, -can, can) / v + 5 * out, tyres = clamp(needAt(pull, v, arch, bank) + (3.2 + 14 * loose) * (turns - car.turn), -can, can), // (loose: the tail comes round, so stopping that is worth more than the line)
    used = Math.min(0.985, Math.abs(tyres) / can * 1.04), front = Math.atan2(car.side + CAR.front * car.turn, v);
  let wheels = clamp(front + Math.sign(tyres) * Math.atan(slipFor(used) * TYRE.across * 1.12), -STEER_MOST, STEER_MOST);
  // ---- the feet: the pace of the course a moment ahead; and what one feels through the seat: a wheel that spins, a wheel that stands, a tail that comes round
  const early = v * 0.09, off = Math.abs(mind.offset) * 0.006 + (mind.door && !mind.wrong ? 0.05 : 0), wrong = thing.hand && wrap(way, car.s) < mix(thing.from, thing.to, 0.25) ? mind.wrong : 0, goalAt = (s) => read(way, pace, s) * (1 - off + wrong), want = Math.min(goalAt(car.s + early), held), soon = Math.min(goalAt(car.s + early + v * 0.12), held);
  const ax = (soon - want) / 0.12 + 5 * (want - car.speed), against = againstAt(v) + G * read(way, way.slope, car.s), next = Math.min(0.985, Math.max(used, 0.96 * v * v * Math.abs(read(way, way.lineBend, car.s + v * 0.30)) / can)), spare = Math.sqrt(Math.max(0.02, 1 - used * used)), left = Math.sqrt(Math.max(0.02, 1 - next * next)); /* (left: with the bend that comes next: a foot that is down when the car has to lean over to the other side turns it round) */ let throttle = 0, brake = 0;
  if (ax > -against * 0.6) throttle = clamp(Math.min(ax + against, goAt(Math.min(v, 14)) * (0.16 + 0.84 * left)) * CAR.mass / Math.min(CAR.torque / TYRE.radius, CAR.power / v), 0, 1); else brake = clamp((-ax - against) * CAR.mass / CAR.brake, 0, stopAt(v) * (wrong ? 1.12 : 0.97) * (0.25 + 0.75 * spare) * CAR.mass / CAR.brake) * (1 - 0.7 * mirror); if (wrong && brake > 0.5) brake = 1; // (it stamps on it: a puff of smoke)
  if (mind.nap && car.s > mind.nap[0]) { if (car.s > mind.nap[1]) mind.nap = null; else throttle = Math.min(throttle, 0.22); }
  if (style.loose && !mind.nap && thing.hand && Math.abs(bend) > 0.022 && Math.abs(car.slide) < 0.12) throttle = Math.min(1, throttle * 1.35);
  let wants = throttle > 0.05; const bites = clamp((1.30 - car.rubbing[1]) / 0.35, 0.05, 1); throttle *= bites * clamp(1.5 - Math.abs(car.slide) * 4, 0, 1); if (!wrong) brake *= clamp((1.30 - Math.max(car.rubbing[0], car.rubbing[1])) / 0.30, 0.15, 1);
  if (Math.abs(car.across) > HALF + 0.6) { throttle = Math.min(throttle, 0.55); brake = Math.min(brake, Math.abs(rel) > 0.5 ? 1 : 0.25); }
  // ---- turned round, or with its nose in the barrier: first come to rest, then round with the wheels hard over, or back a little
  const round = Math.abs(rel) > 2.2 && Math.abs(car.across) > 2 ? Math.sign(car.across) : -Math.sign(rel || 1); // the way round that is shorter; facing backwards at the edge: towards the road
  if (Math.abs(rel) > 1.15 && !car.back) { if (Math.abs(car.speed) + Math.abs(car.side) > 6) return { wheels: front, throttle: 0, brake: 0.7 }; wheels = round * STEER_MOST; throttle = 0.30 * bites; brake = 0; wants = true; }
  // (it makes up its mind to go back, for two seconds or until its tail meets something, and only then stops and goes forwards: else it would stand at the barrier and never do either)
  if (mind.out > 0) { mind.out -= STEP; if (car.back && mind.out < 1.2 && car.speed > -0.25) mind.out = 0; return { wheels: -round * STEER_MOST * 0.8, throttle: 0, brake: car.back ? 0.15 + 0.85 * bites : 1 }; }
  if (car.back) return { wheels: round * STEER_MOST * 0.8, throttle: 1, brake: 0 };
  mind.lost = Math.abs(car.speed) < 0.8 && wants ? mind.lost + STEP : Math.max(0, mind.lost - 4 * STEP); if (mind.lost > 0.9) { mind.lost = 0; mind.out = 2; }
  return { wheels, throttle, brake };
}
// How good a day each rival has, and how good a lap: a share of its grip. Thrown from the seed; where the visitor is has no part in it.
export const form = (seed, k, lap) => 0.090 * scatter(seed, 900 + k) + 0.030 * scatter(seed, 940 + 7 * k + lap); // everybody has better and worse days, and laps
export function daily(mind, style, day = 0) { const k = STEP / 1.8; mind.corner += (clamp(style.corner + day, 0.30, 0.97) - mind.corner) * k; mind.brake += (clamp(style.brake + day, 0.30, 0.96) - mind.brake) * k; }
