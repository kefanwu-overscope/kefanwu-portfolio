// The chain of skills of FULL THROTTLE (drive): what one does well is worth points, one thing after another multiplies them, and they are only safe once one has driven on cleanly.
// A hit, a trip over the grass or a spin loses what is not banked yet. Rules only: no THREE, no DOM, no clock, no Math.random. All chosen for play.
import { clamp } from './race-core.js';
import { CAR, STEP, askedStop, paceOf, stopAt } from './drive-car.js';
import { HALF, lead, read, thingAt } from './drive-track.js';

// name on the screen, points
export const SKILLS = Object.freeze({
  start: { name: 'Good start', points: 100 },
  clean: { name: 'Clean corner', points: 100 },
  perfect: { name: 'Perfect corner', points: 200 },
  late: { name: 'Late braking', points: 150 },
  slide: { name: 'Slide', points: 60 },      // and more the longer and the wider it is
  near: { name: 'Near miss', points: 120 },
  pass: { name: 'Overtake', points: 250 },
  tow: { name: 'Slipstream', points: 100 },  // once for each time behind somebody
});
export const MOST_TIMES = 5;     // the chain multiplies by the number of its skills; with the fifth it is full and safe at once
export const BANK_AFTER = 2.6;   // s without a new skill, on the road and untouched, and the points are safe (the interface's fuse runs exactly as long)
export const SLIDES = 0.17; // rad between where it points and where it goes: from here on it is a slide (10 degrees)
const CLEAN = 0.80, PERFECT = 0.93; // mean share of the corner's pace

export const newSkills = () => ({ chain: 0, times: 1, open: 0, banked: 0, best: 0, count: 0,  quiet: 0, corner: null, foot: false, late: null, slide: null, tow: 0, near: [0, 0, 0, 0, 0, 0], beside: [0, 0, 0, 0, 0, 0], waiting: null, started: false });

function add(skills, events, type, extra = 0) {
  const points = Math.round((SKILLS[type].points + extra) / 10) * 10; skills.chain += 1; skills.count += 1; skills.times = Math.min(MOST_TIMES, skills.chain); // every skill in a chain multiplies it once more: sum x number, as it stands on the screen
  skills.open += points; skills.quiet = 0; events.push({ type: 'skill', skill: type, name: SKILLS[type].name, points, times: skills.times, open: skills.open });
  if (skills.chain >= MOST_TIMES) bank(skills, events);
}
export function bank(skills, events) { if (!skills.open) return; const points = skills.open * skills.times; skills.banked += points; skills.best = Math.max(skills.best, points); events.push({ type: 'bank', points, times: skills.times }); clear(skills); }
export function lose(skills, events, why) { if (skills.corner) skills.corner.dirty = true; skills.late = null; skills.slide = null; if (skills.open) events.push({ type: 'lost', points: skills.open * skills.times, why }); clear(skills); }
function clear(skills) { skills.chain = 0; skills.times = 1; skills.open = 0; skills.quiet = 0; }

// One step for the visitor's car. passed: which rivals it has just overtaken (for good).
export function judge(state, way, input) {
  const { skills, cars, events } = state, car = cars[0], v = car.speed, pace = paceOf(way, 0.94, 0.94), wide = Math.abs(car.across) > HALF + 0.9; skills.quiet += STEP;
  if (!skills.started && car.speed > 11) { skills.started = true; if (state.firstGas !== null && state.firstGas < 0.45) add(skills, events, 'start'); }
  if (wide) lose(skills, events, 'grass'); else if (Math.abs(car.slide) > 1.05) lose(skills, events, 'spin');
  // ---- corners: how quickly, and whether anything went wrong on the way
  const thing = thingAt(way, car.s), id = Math.floor(car.s / way.length) * 100 + thing.index;
  if (skills.corner && skills.corner.id !== id) {
    const { sum, n, dirty, index } = skills.corner, mean = sum / Math.max(1, n); if (!dirty && mean > CLEAN) add(skills, events, mean > PERFECT ? 'perfect' : 'clean');
    if (!dirty && mean > CLEAN && skills.late?.index === index) add(skills, events, 'late', 200 * clamp((skills.late.rate - 0.85) / 0.3, 0, 1)); if (skills.late?.index === index) skills.late = null; skills.corner = null;
  }
  if (!skills.corner && thing.hand && car.s > 0) skills.corner = { id, index: thing.index, sum: 0, n: 0, dirty: false };
  if (skills.corner) { skills.corner.sum += v / read(way, pace, car.s); skills.corner.n += 1; if (state.touched || wide) skills.corner.dirty = true; }
  // ---- the foot on the brake, late
  const foot = car.brake > 0.3 && !car.back; if (foot && !skills.foot && v > 16) { const rate = askedStop(way, pace, car.s, v, 0.05) / stopAt(v); if (rate > 0.80) { const next = thing.hand && read(way, pace, car.s) < v ? thing : way.things.find((one) => one.hand && one.from > car.s % way.length) ?? way.things.find((one) => one.hand); skills.late = { index: next.index, rate }; } } skills.foot = foot;
  // ---- a slide that is caught again
  const angle = Math.abs(car.slide); if (angle > SLIDES && v > 9) { skills.slide ||= { time: 0, most: 0 }; skills.slide.time += STEP; skills.slide.most = Math.max(skills.slide.most, angle); } else if (skills.slide && angle < 0.10) { if (skills.slide.time > 0.4) add(skills, events, 'slide', Math.min(240, 60 * skills.slide.time + 500 * (skills.slide.most - SLIDES))); skills.slide = null; }
  // ---- the others: past them closely, past them for good, and behind them in their tow
  if (car.tow > 0.45 && v > 17) { skills.tow += STEP; if (skills.tow - STEP < 1.2 && skills.tow >= 1.2) add(skills, events, 'tow'); } else if (car.tow < 0.2) skills.tow = 0;
  for (let k = 1; k < cars.length; k++) {
    const other = cars[k], ahead = lead(way, car, other), room = Math.abs(other.across - car.across) - CAR.wide; skills.near[k] = Math.max(0, skills.near[k] - STEP);
    const side = ahead > 0 ? 1 : -1; if (Math.abs(ahead) < 3 && skills.beside[k] && side !== skills.beside[k] && room > 0.08 && room < 0.85 && Math.abs(v - other.speed) > 1.2 && !skills.near[k] && !state.touched) { add(skills, events, 'near'); skills.near[k] = 5; } skills.beside[k] = side;
  }
  for (const k of state.passedNow) add(skills, events, 'pass', state.place === 1 ? 150 : 0);
  if (skills.open && skills.quiet >= BANK_AFTER && !wide) bank(skills, events);
}
