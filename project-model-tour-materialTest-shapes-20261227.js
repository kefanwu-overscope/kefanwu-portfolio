// The soft and the breaking pieces of the material tests' tour (new-tours-20261225): how far the film's neck has run and what the bamboo rod's middle does,
// each worked out from the crosshead's travel and the measured load at that travel alone. No clock of their own, no three.js.
// The load is recorded; where the film necks, how narrow it gets and how the rod's fibres open are drawn, not measured (tools/model-tour/material-tour/README.md).
import { RODS, SPECIMENS } from './project-model-tour-materialTest-data-20261227.js';
import { FIXTURE, GAUGE, NOSE, ROD, SPAN } from './project-model-tour-materialTest-setup-20261227.js';

export const clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
// ---- reading a record: [mm, N, mm, N, ...] ----
export function loadAt(record, x) {
  let a = 0, b = record.length / 2 - 1;
  if (x <= record[0]) return record[1]; if (x >= record[2 * b]) return record[2 * b + 1];
  while (b - a > 1) { const m = (a + b) >> 1; if (record[2 * m] <= x) a = m; else b = m; }
  return mix(record[2 * a + 1], record[2 * b + 1], (x - record[2 * a]) / (record[2 * b] - record[2 * a]));
}
// Engineering strain (%) and stress (MPa) from the specimen's own measured gauge length, width and thickness.
export const strainOf = ({ gauge }, x) => 100 * x / gauge, stressOf = ({ width, thickness }, load) => load / (width * thickness);
// The nose starts above the rod: the travel at which it touches, from the first 5 N back along the published mean slope.
export const SLOPE = 81.7;
export const touchOf = (record) => { let i = 0; while (record[i + 1] < 5) i += 2; const u = (5 - record[i - 1]) / (record[i + 1] - record[i - 1]); return mix(record[i - 2], record[i], u) - 5 / SLOPE; };
export const TOUCH = Object.freeze(Object.fromEntries(Object.entries(RODS).map(([k, record]) => [k, touchOf(record)])));
export const LEAD_ROD = RODS[4];
export const rodLoad = (travel) => (travel <= 0 ? 0 : loadAt(LEAD_ROD, travel + TOUCH[4]));

// ---- the film ----
// Even at first. Where its measured curve bends over (KNEE) a neck starts in the middle: a short length draws out to DRAWN times its length, then its
// shoulders run towards the grips while the load stays nearly flat. The three lengths always add up to the crosshead's travel; the film keeps its volume.
export const FILM = Object.freeze({ width: SPECIMENS['LDPE-1'].width, knee: 12, first: 0.12, drawn: 3.25, shoulder: 0.09, middle: 0.5, held: 0.05 });
const ROWS = 160;
export function neckAt(travel) {
  const total = 1 + travel / GAUGE;
  if (travel <= FILM.knee) return { outside: total, neck: total, share: 0 };
  const outside = 1 + FILM.knee / GAUGE + 0.1 * (1 - Math.exp(-(travel - FILM.knee) / 60)), more = total - outside, neck = outside + more / FILM.first;
  return neck < FILM.drawn ? { outside, neck, share: FILM.first } : { outside, neck: FILM.drawn, share: more / (FILM.drawn - outside) };
}
const plateau = (m, half) => { const d = Math.abs(m - FILM.middle), s = FILM.shoulder; return 1 - smooth((d - half + s / 2) / s); };
// Rows from the lower jaw to the upper one: [height mm above the lower jaw, width share of the film as cut].
const filmRows = new Map();
export function filmAt(travel) {
  const key = Math.round(travel * 1e4); if (filmRows.has(key)) return filmRows.get(key);
  const { outside, neck, share } = neckAt(travel), half = share / 2, stretch = (m) => outside + (neck - outside) * (share ? plateau(m, half) : 0), rows = [], total = 1 + travel / GAUGE; let run = 0, was = stretch(0);
  for (let i = 0; i <= ROWS; i++) { const m = i / ROWS, now = stretch(m); if (i) run += (was + now) / 2 / ROWS; was = now; const free = smooth(Math.min(m, 1 - m) / FILM.held); rows.push([run, mix(1, 1 / Math.sqrt(now), free)]); }
  const fix = total * GAUGE / run; for (const row of rows) row[0] *= fix;
  if (filmRows.size > 400) filmRows.clear(); filmRows.set(key, rows); return rows;
}
export const FILM_ROWS = ROWS;

// ---- the rod ----
// What the load bends elastically (load / slope) the whole rod carries as a beam; the rest of the nose's way is the fold under the nose, its two arms
// rolling on the supports. The crack is as deep as the load it no longer carries.
const REACH = SPAN / 2, R = FIXTURE.roller + ROD.radius, ROUND = R + NOSE.tip + ROD.radius, PEAK = Math.max(...LEAD_ROD.filter((v, i) => i % 2));
const PEAK_AT = LEAD_ROD[LEAD_ROD.indexOf(PEAK) - 1] - TOUCH[4];
export function rodAt(travel) {
  if (travel <= 0) return { bow: 0, fold: 0, crack: 0, load: 0 };
  const load = rodLoad(travel), bow = Math.min(travel, load / 83.3), rest = travel - bow; let fold = Math.atan(rest / REACH);
  for (let i = 0; i < 8; i++) { const c = Math.cos(fold), f = REACH * Math.tan(fold) - ROUND * (1 / c - 1) - rest, d = REACH / (c * c) - ROUND * Math.sin(fold) / (c * c); fold -= f / d; }
  // (never closing again where the load recovers a little: the least load so far decides)
  let least = PEAK; for (let i = 1; i < LEAD_ROD.length; i += 2) { const x = LEAD_ROD[i - 1] - TOUCH[4]; if (x > PEAK_AT && x <= travel) least = Math.min(least, LEAD_ROD[i]); } if (travel > PEAK_AT) least = Math.min(least, load);
  return { bow, fold, crack: travel > PEAK_AT ? 1 - least / PEAK : 0, load };
}
// The rod's axis height over its place at rest, under the nose, for a fold (its arms stay on the rollers).
const sink = (fold) => REACH * Math.tan(fold) - R * (1 / Math.cos(fold) - 1);
// A point of the rod: s mm along it from the middle, (up, side) mm across it from its axis. half: which of its two halves it belongs to.
export function rodPoint({ bow, fold, crack }, s, up, side, half) {
  const r = ROD.radius, a = Math.abs(s), deep = r - 2 * r * (0.06 + 0.94 * crack); // (below this height the fibres have parted)
  const joined = crack ? smooth((deep + 0.55 - up) / 0.9) : 0, long = mix(5, 0.35, joined), arm = fold * smooth(a / long);
  // the upper side's line, from the middle out: turned by the fold beyond a short round
  const bend = 2.6, n = 12; let x = 0, y = 0; const end = Math.min(a, bend); for (let i = 0; i < n; i++) { const t = fold * smooth((i + 0.5) / n * end / bend); x += Math.cos(t) * end / n; y += Math.sin(t) * end / n; } if (a > bend) { x += (a - bend) * Math.cos(fold); y += (a - bend) * Math.sin(fold); }
  const elastic = a < REACH ? bow * (1 - 1.5 * a / REACH + 0.5 * (a / REACH) ** 3) : -1.5 * bow / REACH * (a - REACH), slope = a < REACH ? 1.5 * bow / REACH * (1 - (a / REACH) ** 2) : 1.5 * bow / REACH;
  const turn = arm + slope * (joined ? 1 : smooth(a / 3)), h = r - up; // (h: under the upper side)
  // the short round lies a little above the sharp corner the arms would meet in
  const lift = fold ? bend * Math.sin(fold) - bendRise(fold, bend, n) - (bend * Math.cos(fold) - bendRun(fold, bend, n)) * Math.tan(fold) : 0;
  const top = r / Math.cos(fold) - sink(fold) + lift - elastic;
  return [(half || Math.sign(s) || 1) * (x + h * Math.sin(turn)), top + y - h * Math.cos(turn), side];
}
const bendRise = (fold, bend, n) => { let y = 0; for (let i = 0; i < n; i++) y += Math.sin(fold * smooth((i + 0.5) / n)) * bend / n; return y; };
const bendRun = (fold, bend, n) => { let x = 0; for (let i = 0; i < n; i++) x += Math.cos(fold * smooth((i + 0.5) / n)) * bend / n; return x; };
