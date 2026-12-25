// The course and an illustration of a lap on it. The course's middle line is read off the team's photograph of the taped floor and put back into
// plan (the camera looked down at a slant: the tape's width at the top and at the bottom of the picture gives the slant, a square floor plate the
// depth). The lap is a small simulation of the team's own control law (final code: base 100, steering 60, Kp 0.6, the three fixed steps at a sharp
// turn) on that line; its speed is set so that the lap takes the measured 18 s. It is a drawing of how the car drives, not a recording.
import { RADIUS, SENSORS, TAPE, TRACK } from '../../line-follower-frame-20261227.js';
const SEEN = [[173, 191], [90, 193], [8, 194.5], [80, 154], [165, 102], [215, 92], [315, 62], [400, 61], [485, 62], [500, 76], [518, 78], [530, 63], [548, 58], [565, 64], [580, 80], [610, 148], [613, 165], [601, 177], [584, 172], [570, 152], [558, 137], [542, 128], [500, 125], [415, 125], [396, 135], [387, 155], [388, 190], [405, 212], [440, 226], [475, 236], [500, 249], [511, 270], [512, 312], [530, 332], [578, 360], [591, 385], [589, 414], [574, 428], [545, 428], [500, 415], [455, 403], [410, 411], [370, 395], [295, 408], [255, 400], [230, 376], [203, 366], [175, 372], [160, 363], [155, 351], [165, 342], [198, 333], [215, 312], [255, 281], [292, 250], [304, 225], [300, 208], [286, 186], [272, 182], [257, 196], [246, 193], [241, 181], [229, 178], [213, 190]];
const a = 5.876, b = 0.01006, K = 10.4;
const plan = ([x, y]) => [(x - 312) / (a + b * y) * TAPE, K * (1 / (a + b * 191) - 1 / (a + b * y)) / b * TAPE]; // x right, y down the picture
const flat = SEEN.map(plan);
// The model's plane has y away from the viewer; seen from above with x to the right the picture's down is towards the viewer.
const up = flat.map(([x, y]) => [x, -y]);
// The start: where the car stands, heading (0, -1) in its own frame. The first leg runs to the picture's left.
const away = [up[1][0] - up[0][0], up[1][1] - up[0][1]], l = Math.hypot(...away), c = -away[1] / l, s = away[0] / l; // turns the first leg onto (0, -1)
const START = 60; // the axle stands so far before the start line's tape
export const COURSE = up.map(([x, y]) => { const u = x - up[0][0], v = y - up[0][1]; return [+(u * c + v * s).toFixed(1), +(-u * s + v * c).toFixed(1)]; });
export const LONG = COURSE.reduce((sum, p, i) => sum + Math.hypot(p[0] - COURSE[(i + 1) % COURSE.length][0], p[1] - COURSE[(i + 1) % COURSE.length][1]), 0);
const off = (x, y) => { let best = Infinity; for (let i = 0; i < COURSE.length; i++) { const [ax, ay] = COURSE[i], [bx, by] = COURSE[(i + 1) % COURSE.length], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); best = Math.min(best, Math.hypot(ax + t * dx - x, ay + t * dy - y)); } return best; };
const X = [-255, -12, -10, -8, -6, -4, -2, 2, 4, 6, 8, 10, 12, 255]; X[1] = -8 - 4; // the code's own units: centre -8 and 8, pitch 2
for (let i = 1; i < 7; i++) X[i] = -8 + (i - 3) * 2; for (let i = 7; i < 13; i++) X[i] = 8 + (i - 10) * 2;
export function drive(gain, { step = 0.002, lag = 0.05 } = {}) {
  let x = COURSE[0][0], y = COURSE[0][1] + START, h = 0, t = 0, L = 0, R = 0, phase = 0, far = 0; const log = [];
  const phases = [];
  while (t < 60) {
    const ch = Math.cos(h), sh = Math.sin(h), bits = SENSORS.map(([sx, sy]) => Number(off(x + sx * ch - sy * sh, y + sx * sh + sy * ch) < TAPE / 2));
    let l, r;
    if (!phase && bits[13]) { phase = 1; phases.push([1, t]); }
    if (phase === 1 && !bits[13]) { phase = 2; phases.push([2, t]); } else if (phase === 2 && bits[13]) { phase = 3; phases.push([3, t]); } else if (phase === 3 && bits[5]) { phase = 0; phases.push([0, t]); }
    if (phase) [l, r] = [[120, 40], [120, 0], [100, 0]][phase - 1];
    else { const lit = bits.reduce((o, v, i) => (v ? [...o, i] : o), []); let sum = 0; for (const i of lit) sum = Math.trunc(sum + X[i]); const e = lit.length ? Math.trunc(sum / lit.length) : 0, turn = 60 * 0.6 * e; l = Math.max(-255, Math.min(255, Math.trunc(100 + turn))); r = Math.max(-255, Math.min(255, Math.trunc(100 - turn))); }
    log.push({ t, x, y, h, bits: bits.join(''), l, r, phase });
    L += (l - L) * step / lag; R += (r - R) * step / lag;
    // (heading h: 0 is -y; the car's left is +x, so a faster left wheel turns it to its right, -x: h falls ... y grows backwards)
    const v = gain * (L + R) / 2, w = gain * (L - R) / TRACK; h -= w * step; x += v * Math.sin(h) * step; y -= v * Math.cos(h) * step; t += step;
    far = Math.max(far, Math.hypot(x - COURSE[0][0], y - COURSE[0][1] - START));
    if (t > 3 && far > 800 && Math.hypot(x - COURSE[0][0], y - COURSE[0][1] - START) < 25) return { log, phases, lap: t };
  }
  return { log, phases, lap: null };
}
export { RADIUS };
