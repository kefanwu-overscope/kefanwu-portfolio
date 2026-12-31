// How the aircraft of STRAIGHT UP flies. One small model for both ways of flying, with a tilt that runs from 0 (upright, hanging on its propellers) to 1 (laid
// over, nose ahead) and never jumps. Everything else follows from it: standing up puts the whole body across the wind, which brakes hard and throws the aircraft
// up; lying down again it has thrust ahead but no speed yet, so its wings carry little and it sinks.
// Rules only: no THREE, no DOM, no clock, no Math.random. A game: every number is chosen for play. None is a measurement, a calculation or a property of the real
// Javelin, which is in progress.
import { STEP, chance, clamp, mix, towards } from './race-core.js';
import { HIGH, SIDE, bendsAt } from './jet-course.js';
export { STEP };

export const BODY = 0.5;          // m, half as wide as the aircraft with its propellers (drawn 3.3 times its size: 1.8 m long)
export const FLIP = 1 / 0.3;      // 1/s: upright to laid over in 0.3 s, and back: at once, but one sees it turn
export const HANG = 7;            // m/s, how fast it goes on along the course while it is upright: ahead, or up in the tower
export const CLIMB = Object.freeze([2, 10]); // m/s up a vertical climb with the stick right down and right up; in the middle HANG
export const FAST = 25;           // m/s, level and laid over, alone and without a chain
export const PUSH = 20;           // m/s2, thrust ahead when laid over: 7 to 20 m/s in about a second
export const BROAD = 0.066;       // 1/m, the body across the wind: from 26 to 11 m/s in about 16 m
export const LEVEL = Object.freeze({ up: 8.5, over: 14, from: 18 }); // m/s to the side and up or down that a full stick gives, upright and laid over; laid over it needs `from` m/s to have all of it
export const ANSWER = Object.freeze({ up: 0.09, over: 0.11, most: 95 }); // s, how soon the aircraft does what the stick says; m/s2 at the most
export const DRIFT = 0.34;        // s: a bend carries it outwards at this times v2 / radius
export const SINK = 9.5, CARRY = 17; // m/s down when laid over without any speed; from CARRY m/s on the wings carry it
export const THROW = 0.4;         // of the speed above HANG that becomes a throw upwards while it stands up
export const FALL = 10;           // m/s2, down a slope and against a climb
export const GUST = 1.3;          // m/s, how much the air pushes it about, another way in each race
export const DRAFT = Object.freeze({ near: 2.5, far: 30, wide: 2.4, fast: 3.4 }); // m behind another one, m beside its track; m/s more in its slipstream
export const LINK = 0.55;         // m/s faster for every link of a chain
export const FLOOR = 0.75;        // m over the ground, where the belly scrapes
export const KEYS = Object.freeze({ go: 7.5, back: 11 }); // 1/s: an arrow key held goes to a full stick in 0.13 s, let go it comes back
export const HAND = 16;           // 1/s: no finger or mouse moves the stick faster

const QUARTER = Math.PI / 2;
export const newFlyer = (u = 0) => ({ s: 0, u, w: 0, v: 0, du: 0, dw: 0, tilt: 0, up: false, x: 0, y: 0, bank: 0, draft: 0, links: 0, sway: 0, air: 0 });

// input: x, y from -1 to 1 (plus is right, plus is up), or keyX, keyY as -1, 0 or 1; up: true while the button is held.
export function hand(flyer, input) {
  const { x, y, keyX, keyY } = input || {};
  for (const [axis, wish, key] of [['x', x, keyX], ['y', y, keyY]]) {
    if (key) flyer[axis] = towards(flyer[axis], Math.sign(key), (flyer[axis] * key < 0 ? KEYS.go + KEYS.back : KEYS.go) * STEP);
    else if (Number.isFinite(wish)) flyer[axis] = towards(flyer[axis], clamp(wish, -1, 1), HAND * STEP); else flyer[axis] = towards(flyer[axis], 0, KEYS.back * STEP);
  }
  flyer.up = !!input?.up;
}
const gust = (seed, s) => { const a = 2 * Math.PI * chance(seed, 41), b = 2 * Math.PI * chance(seed, 42), k = 17 + 9 * chance(seed, 43); return 0.6 * Math.sin(s / k + a) + 0.4 * Math.sin(s / (k * 0.41) + b); };
// What of the stick is there: m/s to the side for a full one, at this tilt and speed.
export function grip(tilt, v) { const over = Math.sin(tilt * QUARTER) ** 2; return mix(LEVEL.up, LEVEL.over * clamp(v / LEVEL.from, 0.15, 1), over); }
// Where it drifts with the stick in the middle: { u, w }, m/s (bends, sinking, the throw). A good pilot steers against it before it shows.
export function drift(flyer, bends) {
  const { v, tilt } = flyer, upright = Math.cos(tilt * QUARTER) ** 2, over = 1 - upright, level = Math.cos(bends.pitch), carried = Math.min(1, (v / CARRY) ** 2);
  return { u: -DRIFT * v * v * level * bends.turn, w: -DRIFT * v * v * bends.tip - over * SINK * (1 - carried) * level + upright * THROW * Math.max(0, v - HANG) * Math.max(0, level) };
}
// One step of flight. Changes the flyer; gates, walls and the ground are the race's business (jet-core.js).
export function fly(flyer, way, { seed = 1, pace = 1, power = 1, stop = false } = {}) {
  flyer.tilt = clamp(flyer.tilt + (flyer.up ? -FLIP : FLIP) * STEP, 0, 1);
  const bends = bendsAt(way, flyer.s), upright = Math.cos(flyer.tilt * QUARTER) ** 2, over = 1 - upright, steep = Math.sin(bends.pitch), level = Math.cos(bends.pitch), { v } = flyer;
  // along the course
  const top = (FAST + LINK * flyer.links + DRAFT.fast * flyer.draft) * pace, wish = stop ? 0.6 : mix(HANG, flyer.y > 0 ? CLIMB[1] : CLIMB[0], Math.abs(flyer.y) * Math.max(0, steep));
  const ahead = over * (PUSH * pace * Math.max(0, level) ** 0.5 - PUSH * pace * (v / top) ** 2 * Math.sign(v)) - FALL * steep * over;
  const hang = upright * (clamp((wish * pace - v) * 5, v > wish ? -7 : -14, 15) - BROAD * Math.max(0, v * v - HANG * HANG));
  flyer.v = clamp(v + (ahead + hang) * power * STEP, -6, 60);
  // to the side, and up and down; on a climb the course itself is up, and the distance to the tower's back wall keeps itself
  const most = grip(flyer.tilt, v), lift = mix(clamp(level, 0, 1), Math.max(level, 0.8), over), away = drift(flyer, bends), keep = Math.max(0, steep - 0.3) * upright * -4.5 * flyer.w;
  flyer.air = gust(seed, flyer.s); const air = GUST * mix(0.6, 1, over);
  let wu = -flyer.x * most + away.u + flyer.sway + flyer.air * air, ww = flyer.y * most * lift + away.w + keep + gust(seed + 7, flyer.s) * air * level;
  if (Math.abs(flyer.u) > SIDE - 2 && wu * flyer.u > 0) wu *= Math.max(0, (SIDE - Math.abs(flyer.u)) / 2); if (flyer.w > HIGH - 2 && ww > 0) ww *= Math.max(0, (HIGH - flyer.w) / 2); // the edge of the course
  const soon = mix(ANSWER.up, ANSWER.over, over), was = flyer.du; flyer.du += clamp((wu - flyer.du) / soon, -ANSWER.most, ANSWER.most) * STEP; flyer.dw += clamp((ww - flyer.dw) / soon, -ANSWER.most, ANSWER.most) * STEP;
  flyer.u += flyer.du * STEP; flyer.w += flyer.dw * STEP;
  flyer.s = Math.max(0, flyer.s + flyer.v / clamp(1 - flyer.u * bends.turn * level - flyer.w * bends.tip, 0.55, 1.6) * STEP); // the inside of a bend is shorter
  // it leans into what it does: rad, plus to the left
  const lean = clamp(((flyer.du - was) / STEP * 0.6 + v * v * bends.turn * level) / 26 + flyer.du * 0.035, -1, 1) * mix(0.35, 1.05, over); flyer.bank += (lean - flyer.bank) * (1 - Math.exp(-STEP / 0.1)); flyer.sway = 0;
  return bends;
}
// How hard the propellers work, 0 to 1, for the sound and for how fast they turn.
export const effort = (one) => (one.s === 0 ? 0.12 : clamp(mix(0.55 + 0.05 * one.v * (one.y > 0 ? one.y : 0.3 * one.y), 1 - 0.012 * Math.max(0, one.v - 10), one.tilt), 0.3, 1));
// How far it still goes until it has come down to `to`, when the button goes down now, m; and how long that takes, s.
const table = new Map();
export function brake(v, to) {
  const key = Math.round(to * 10); if (!table.has(key)) { // once for each speed that is asked for: from 60 m/s down
    const rows = []; for (let from = Math.ceil(to); from <= 60; from += 2) { let u = Math.max(from, to), tilt = 1, s = 0, t = 0; while (u > to && t < 5) { tilt = Math.max(0, tilt - FLIP * STEP); const upright = Math.cos(tilt * QUARTER) ** 2, over = 1 - upright; u += (over * PUSH * (1 - (u / FAST) ** 2) + upright * (clamp((HANG - u) * 5, -7, 15) - BROAD * Math.max(0, u * u - HANG * HANG))) * STEP; s += u * STEP; t += STEP; } rows.push([s, t]); } table.set(key, rows);
  }
  if (v <= to) return { long: 0, time: 0 }; const rows = table.get(key), g = clamp((v - Math.ceil(to)) / 2, 0, rows.length - 1.001), i = Math.floor(g); return { long: mix(rows[i][0], rows[i + 1][0], g - i), time: mix(rows[i][1], rows[i + 1][1], g - i) };
}
