// The brake rotor's two beats about heat (seven-tours-20261223, the owner's second round of remarks): where its heat comes from and goes
// to, and its temperature over the 22 simulated laps, drawn live. For project-model-tour-brakeSim-20261223.js, which hands over its own views
// and channels (heatBeats) and puts withHeat round its toolkit; nothing else asks for this file.
//
// The disc's colour, every step of the curve and the disc's own pace come from the owner's own endurance model run, thinned:
// assets/model-tour/brake-heat-20270107/ (V3 in the same model since rotor-v3-20270107; trace.js, provenance.json; the tool: tools/model-tour/brake-tour/trace.py). The model has one
// temperature for the whole rotor, so the disc wears one even colour; pads, hub and caliper keep the metal's (their temperatures are not in the review).
// What is schematic (the pads' travel, the pace of the turning disc, how time runs): tools/model-tour/README.md, "The brake rotor's tour".
// Everything here is a function of the tour's time alone.
import { BRAKING, LAP, LAPS, ROTOR, SPEED } from './assets/model-tour/brake-heat-20270107/trace.js';
import { drawnAt, leftAt, rampColour, tintAt } from './project-model-tour-toolkit-20261223.js';
import { alongLine, drive, LONG, paintTrack, segmentAt, toldAt, trackRoom, wordsOf } from './project-model-tour-brake-track-20261227.js';

const clamp01 = (u) => Math.max(0, Math.min(1, u)), smooth = (u) => { u = clamp01(u); return u * u * (3 - 2 * u); }, mix = (a, b, u) => a + (b - a) * u;

// ---- the run ----
// A column as it is read: straight lines between its points; and the area under it up to each point, for its mean over a stretch.
function column(pairs, fine) {
  const n = pairs.length / 2, x = new Float64Array(n), y = new Float64Array(n), area = new Float64Array(n);
  for (let i = 0, ms = 0, value = 0; i < n; i++) { ms += pairs[2 * i]; value += pairs[2 * i + 1]; x[i] = ms / 1000; y[i] = value / fine; if (i) area[i] = area[i - 1] + (x[i] - x[i - 1]) * (y[i] + y[i - 1]) / 2; }
  const before = (s) => { let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (x[m] <= s) a = m; else b = m; } return a; };
  const at = (s) => { if (s <= x[0]) return y[0]; if (s >= x[n - 1]) return y[n - 1]; const i = before(s); return mix(y[i], y[i + 1], (s - x[i]) / (x[i + 1] - x[i])); };
  const under = (s) => { s = Math.max(x[0], Math.min(x[n - 1], s)); const i = before(s); return area[i] + (s - x[i]) * (y[i] + at(s)) / 2; };
  return Object.freeze({ x, y, at, before, mean: (a, b) => (b - a > 1e-6 ? (under(b) - under(a)) / (b - a) : at((a + b) / 2)), under });
}
export const RUN = Object.freeze({ rotor: column(ROTOR, 10) }), END = RUN.rotor.x.at(-1);
// The model's air, deg C: every run starts from it (296.15 K in the model, the first value of the curve), and so do the colour scale and the curve's axis.
export const AMBIENT = RUN.rotor.y[0];
const DRIVE = column(SPEED, 100), driven = (s) => { const lap = Math.min(LAPS - 1, Math.floor(s / LAP)); return lap * DRIVE.under(LAP) + DRIVE.under(s - lap * LAP); };
// The car's speed, m/s: every lap is driven alike.
export const speedAt = (s) => DRIVE.at(s >= END ? LAP : ((s % LAP) + LAP) % LAP);
// How far the car is in its lap, m, and what it is doing there: the model's braking, or its own kind of segment.
const lapOf = (s) => Math.max(0, Math.min(LAPS - 1, Math.floor(s / LAP))), inLap = (s) => Math.max(0, Math.min(LAP, s - lapOf(s) * LAP)); // (after the last lap it stands on the line)
export const metresAt = (s) => DRIVE.under(inLap(s)) - DRIVE.under(0);
export const doingAt = (s) => { const own = Math.min(LAP - 1e-3, inLap(s)); return BRAKING.some(([a, b, kJ]) => kJ > 0 && own >= a && own < b) ? 'braking' : segmentAt(DRIVE.under(own)).corner ? 'cornering' : 'straight'; };
export const ZONES = Object.freeze(BRAKING.filter(([, , kJ]) => kJ > 0).map(([a, b]) => Object.freeze([DRIVE.under(a), DRIVE.under(b)])));
const speedOver = (a, b) => (b - a > 1e-6 ? (driven(b) - driven(a)) / (b - a) : speedAt((a + b) / 2));
export const BRAKED = Object.freeze(BRAKING.map((one) => Object.freeze(one)));
export { LAP, LAPS };

// ---- how the run's time goes by in the picture ----
// keys: [seconds of the beat, seconds of the run, run seconds a second there, 'grow']. Between two keys it runs smoothly; with 'grow' its
// logarithm does, so that a view that opens with it opens at one pace. Held before the first key and after the last.
export function clock(keys) {
  const part = (t) => { let i = 1; while (i < keys.length - 1 && t >= keys[i][0]) i++; return i; };
  const curve = (t, slope) => {
    if (t <= keys[0][0]) return slope ? 0 : keys[0][1];
    if (t >= keys.at(-1)[0]) return slope ? 0 : keys.at(-1)[1];
    const i = part(t), [t0, a, ra = 0] = keys[i - 1], [t1, b, rb = 0, grow] = keys[i], h = t1 - t0, u = (t - t0) / h;
    const [p, q, m, n] = grow ? [Math.log(a), Math.log(b), ra / a, rb / b] : [a, b, ra, rb];
    const value = p * (1 + 2 * u) * (1 - u) ** 2 + m * h * u * (1 - u) ** 2 + q * u * u * (3 - 2 * u) + n * h * u * u * (u - 1);
    if (!slope) return grow ? Math.exp(value) : value;
    const rate = (6 * u * (u - 1) * (p - q)) / h + m * (1 - u) * (1 - 3 * u) + n * u * (3 * u - 2);
    return grow ? rate * Math.exp(value) : rate;
  };
  return Object.freeze({ at: (t) => curve(t, false), rate: (t) => curve(t, true), keys });
}
// Where the run goes by faster than QUICK of its seconds in one of ours, a braking is over within two or three pictures: what the parts wear
// (and the pace of the disc) is then a mean over the last and the next SPAN of our seconds, not a colour that flickers: a soft one, the mean of
// SOFT means over half as long, so that no single braking is seen to come in or to go out. The curve is drawn whole all the same.
const QUICK = 14, SPAN = 0.5, SOFT = 12;
function over(time, t, mean) {
  const s = time.at(t), wide = SPAN * Math.max(0, time.rate(t) - QUICK);
  if (!(wide > 0)) return mean(s, s);
  let sum = 0; for (let k = 0; k < SOFT; k++) { const c = s + wide * ((k + 0.5) / SOFT - 0.5); sum += mean(Math.max(0, Math.min(END - 1e-3, c - wide / 2)), Math.min(END, Math.max(1e-3, c + wide / 2))); }
  return sum / SOFT;
}
export const worn = (time, name) => (t) => over(time, t, RUN[name].mean);

// The disc's turning: so many degrees for each metre the car goes at that moment (its own pace is 1.42 degrees a second for each m/s, so at
// 25 m/s it turns at 36: no more than three holes pass any place in a second, and nowhere does a hole come near the next one's place
// between two pictures). It comes up to that pace over `up`, and is brought to a stand over the last `down` seconds before about `by`, on a
// sixth of a turn, where the disc looks as it did at the start.
export const PACE = 1.42;
const STEP = 0.05;
export function turning(time, { from = 0, up, by, down }) {
  const dt = 0.01, speed = (t) => over(time, t, speedOver), till = by + 2.2;
  const paces = Array.from({ length: Math.round(till / dt) + 1 }, (unused, i) => PACE * speed(i * dt) * smooth((i * dt - up[0]) / (up[1] - up[0])));
  const turned = (stop) => { const out = [from]; for (let i = 1; i < paces.length; i++) { const left = (k) => paces[k] * (1 - smooth((k * dt - stop + down) / down)); out.push(out[i - 1] + dt * (left(i) + left(i - 1)) / 2); } return out; };
  const most = turned(by).at(-1), goal = Math.floor(most / 60) * 60;
  let a = by - 2.6, b = by; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (turned(m).at(-1) < goal) a = m; else b = m; }
  const all = turned((a + b) / 2), every = Math.round(STEP / dt), keys = [[0, from]];
  for (let i = every; i < all.length && i * dt <= by + 1e-9; i += every) keys.push([+(i * dt).toFixed(3), i * dt >= (a + b) / 2 ? goal : all[i], 'steady']);
  return keys;
}

// The pads close just before the car brakes and let go just after it, where the braking lasts long enough in the picture to be seen.
const CLOSE = 0.24, OPEN = 0.3;
export function pressing(windows) {
  const keys = [[0, 0]];
  for (const [a, b] of windows) keys.push([a - CLOSE, 0], [a, 1], [b, 1], [b + OPEN, 0]);
  return keys;
}

// ---- one scale for both beats ----
// The colour of a temperature: cool steel blue, pale where the disc comes near its working range, rose in it, crimson and plum above. A scale laid on the metal, not the colour hot iron has.
export const HEAT = Object.freeze({ range: [AMBIENT, 800], ramp: ['#5f8fbf', '#7fa6cb', '#a3c0d6', '#cbd6d9', '#e6d7d2', '#e6b1a9', '#da7b7a', '#c54c60', '#a9325a', '#8c2656', '#702155', '#581e52', '#47204f'] });
// How light each of the disc's finishes stands under the page's light (0 to 1): its colour keeps that light and shade.
const METAL = Object.freeze({ 'Ground cast iron, outboard face': 0.74, 'Ground cast iron, inboard face': 0.74, 'Waterjet-cut edge': 0.5, 'Cut hole wall': 0.5 });
// The toolkit lays a colour on a part as on paper; here it is laid on the metal: darker where the metal is, up to white where it shines.
export const FLAT = /gl_FragColor\.rgb = mix\(gl_FragColor\.rgb, uTourTint \*[^\n]*?, uTourTintMix\);/;
const ON_METAL = `float heatLight = dot(gl_FragColor.rgb, vec3(0.2126, 0.7152, 0.0722)) / uHeatMetal;
	vec3 heatSeen = mix(uTourTint * (0.42 + 0.58 * min(heatLight, 1.0)), vec3(1.0), 0.42 * smoothstep(1.0, 1.5, heatLight));
	gl_FragColor.rgb = mix(gl_FragColor.rgb, heatSeen, uTourTintMix);`;

// ---- the two beats ----
const FAST = [9.9, 13.8]; // (s of the live beat: between them the run's laps go by faster than the point on the course)
const PRESS = [13, 28]; // (a braking's arrows, mm long: 40 kJ and 60 kJ)
export function heatBeats({ text, at, mm, view, light, channels, pageLight, join, faceOn, massEnd, parts, brake, mount, caliperAll, alone, stopped }) {
  const page = 'caseStudyData.brakeSim', chapter = 'caseStudySupplements.brakeSim.sections[8].items[2].value', DEG = Math.PI / 180;
  const ringAt = (r, degrees, x = 0) => at(x, r * Math.cos(degrees * DEG), r * Math.sin(degrees * DEG)), ghosted = [...parts.caliperOut, 'caliper_screws'];
  const tints = (time, draw, out) => [{ parts: parts.rotor, ramp: HEAT.ramp, range: HEAT.range, value: worn(time, 'rotor'), draw, out }];
  const scale = (draw, out) => ({ kind: 'heat', label: text('Temperature', `${page}.chapters[2].title`), labels: { band: text('350–450°C', `${page}.engineering.checks[1][2]`) }, band: [350, 450], draw, out });

  // Heat in, heat out. Two brakings of the last lap, the second the harder one, and what the disc loses after each.
  const last = (LAPS - 1) * LAP, [B, C] = [BRAKED[5], BRAKED[6]], FIRST = [3.1, 4.3], SECOND = [7.3, 8.7];
  const time = clock([[1.3, last + 37.4, 0], [FIRST[0], last + B[0], 0.4], [FIRST[1], last + B[1], 0.4], [SECOND[0], last + C[0], 0.6], [SECOND[1], last + C[1], 0.6], [12.6, last + 52.9, 0]]);
  const arrow = (label, items, windows, more = {}) => windows.map(([draw, out], k) => ({ kind: 'mark', type: 'arrow', again: k > 0, items: items.map(([from, to]) => ({ from, to })), stagger: 0.12, label: text(label, chapter), draw, out, ...more }));
  // (on the faces the pads rub, from both ends of the lining on along the ring: out of the caliper and off the pins)
  const along = (r, [y, z], way, long) => { const a = Math.atan2(z, y), b = a + way * long / r; return [at(2.5, r * Math.cos(a), r * Math.sin(a)), at(2.5, r * Math.cos(b), r * Math.sin(b))]; };
  const rubbing = ([, , kJ], window, again) => { const long = mix(...PRESS, (kJ - 40) / 20); return arrow('Braking heat', [[90, 14, 1], [78, 14, 1], [66, 14, 1], [66, -30, -1], [78, -30, -1], [90, -30, -1]].map(([r, z, way]) => along(r, [Math.sqrt(r * r - z * z), z], way, long)), [window], { stagger: 0, labelOn: 0, labelAt: 'end', side: 'right', weight: 1.8, head: 9, again }); };
  const losses = [[4.7, 6.9], [9.1, 12.3]];
  const staged = (k) => losses.map(([a, b]) => [[a + 0.3 * k, a + 0.3 * k + 0.5], [b - 0.3, b]]);
  const heatIn = {
    id: 'thermal-model', eyebrow: 'Thermal model',
    title: text('Heat input and losses', 'caseStudySupplements.brakeSim.sections[0].items[1].label'),
    phoneLine: text('Michigan 2024 track segments set heat input; convection, radiation, and conduction provide cooling.', chapter),
    line: text('The 22-lap simulation tracks braking heat through lumped rotor, pad, hub, and caliper nodes. Michigan 2024 track segments set heat input; convection, radiation, and conduction provide cooling.', chapter),
    leader: null, duration: 14.4, travel: [0, 0.001], caption: [0.9, 13.0], hold: 11,
    camera: { ...view(48, 24), lens: 12, fit: brake, at: [5], margin: 1.12, legendBand: true,
      path: [
        { t: 0.001, ...join.model, legendBand: false },
        { t: 2.0, ...view(48, 24), fit: brake, at: [5], margin: 1.12, hold: 10.5 },
        { t: 14.4, ...faceOn, margin: 1, legendBand: false },
      ] },
    light: light(14.4, { ...pageLight, softbox: [[0, 1], [1.3, 0], [12.9, 0], [14.3, 1]], environment: [[0, 1.1], [1.3, 1], [12.9, 1], [14.3, 1.1]] }),
    tints: tints(time, [1.35, 2.2], [12.35, 12.85]),
    overlays: [
      scale([2.0, 2.4], [12.2, 12.5]),
      ...rubbing(B, [[FIRST[0] + 0.05, FIRST[0] + 0.45], [FIRST[1], FIRST[1] + 0.25]]), ...rubbing(C, [[SECOND[0] + 0.05, SECOND[0] + 0.45], [SECOND[1], SECOND[1] + 0.25]], true),
      ...arrow('Convection', [180, 193, 206].map((a) => [ringAt(99, a), ringAt(125, a)]), staged(0), { labelAt: 'end', side: 'left', phone: { side: 'above' } }),
      ...arrow('Radiation', [222, 235, 248].map((a) => [ringAt(78, a, 4), ringAt(78, a, 50)]), staged(1), { labelAt: 'end', side: 'left', phone: { labelOn: 2, side: 'below' } }),
      ...arrow('Conduction', [62, 100, 138].map((a) => [ringAt(60, a, 5), ringAt(33, a, 5)]), staged(2), { labelOn: 1, labelAt: 'start' }),
    ],
    pose: [], lines: [], clear: [{ parts: mount, out: [12.7, 13.9], in: [14.9, 15] }, { parts: caliperAll, out: [12.6, 13.3], in: [14.9, 15] }, { parts: ghosted, out: [1.0, 2.0], in: [14.9, 15], floor: 0.2 }],
    channels: channels(14.4, { spin: turning(time, { from: stopped, up: [0.7, 2.3], by: 13.8, down: 1.5 }), clamp: pressing([FIRST, SECOND]), air: [[0, 0], [1.1, 0], [2.2, 1], [12.0, 1], [12.6, 0]],
      caliper: [[0, 0], [12.4, 0], [14.2, 1]], mount: [[0, 0], [12.4, 0], [14.1, 1]] }),
  };

  // Braking, live. From the first metre, cold: lap 1 slowly enough to see speed, pads, colour and curve go together; then ever faster through
  // the laps; and the last two brakings again as they come.
  const brakings = [[BRAKED[2], 3.4, 4.2], [BRAKED[3], 5.0, 5.8], [BRAKED[5], 6.9, 7.7], [BRAKED[6], 8.5, 9.4]], final = [[BRAKED[9], 14.2, 14.8], [BRAKED[10], 15.3, 15.75]];
  const slowly = ([[from, to], a, b], lap = 0) => { const rate = (to - from) / (b - a); return [[a, lap * LAP + from, rate], [b, lap * LAP + to, rate]]; };
  const laps = clock([[2.0, 0, 0], ...brakings.flatMap((one) => slowly(one)), [13.8, last + 56.4, 5, 'grow'], ...slowly(final[0], LAPS - 1), slowly(final[1], LAPS - 1)[0], [final[1][2], END, 0]]);
  // The car on the course: the run's own motion in lap 1 and lap 22; between them two rounds and a little at a pace the eye follows.
  const onCourse = (t) => { const s = laps.at(t); return lapOf(s) * LONG + alongLine(metresAt(s)); }, car = drive(onCourse, { from: FAST[0], to: FAST[1], rounds: 2, ease: [0.8, 1.4] });
  const long = 19.6, live = {
    id: 'thermal-result', eyebrow: 'Temperature',
    title: text('Front-rotor working range', `${page}.engineering.checks[1][0]`),
    line: text('94.2% of time at 350–450°C after three warm-up laps, against an 80% target.', 'caseStudySupplements.brakeSim.sections[3].items[1].value'),
    evidence: text('Simulated', `${page}.engineering.checks[1][3]`),
    leader: null, duration: long, travel: [0, 0.001], caption: [0.8, 18.5], hold: 16.6,
    camera: { ...view(48, 24), lens: 12, fit: brake, at: [5], margin: 1.14, panel: 'live',
      path: [
        { t: 0.001, ...massEnd, margin: 1, panel: null },
        { t: 2.2, ...view(48, 24), fit: brake, at: [5], margin: 1.14, phone: { margin: 1.08 }, hold: 15.6 },
        { t: long, ...join.disc, panel: null },
      ] },
    light: light(long, { ...pageLight, softbox: [[0, 1], [0.8, 0], [18.0, 0], [19.4, 1]], sheen: [[0, 1], [0.8, 0]], roll: [[0, -44], [0.8, -44], [0.801, 0]], environment: [[0, 1.1], [0.8, 1], [18.0, 1], [19.4, 1.1]] }),
    pose: [], lines: [],
    tints: tints(laps, [0.95, 1.9], [17.5, 17.95]),
    overlays: [
      scale([2.2, 2.6], [17.4, 17.7]),
      { kind: 'live', time: laps, car, told: (t) => toldAt(t, { rest: [9.65, 10.05], back: [13.8, 14.1], over: [15.8, 16.1] }), words: wordsOf((t) => doingAt(laps.at(t)), 2.0, final[1][2]), band: [350, 450], label: text('Front rotor', `${page}.summary[1][1]`), draw: [2.2, 3.0], out: [17.3, 17.75],
        labels: { band: text('350–450°C', `${page}.engineering.checks[1][2]`), braking: text('Braking', `${page}.chapters[1].detailParagraphs[0]`), cornering: text('Cornering', 'caseStudySupplements.brakeSim.sections[0].items[2].value'), straight: text('Straight', 'caseStudySupplements.brakeSim.sections[0].items[5].value'), course: text('Michigan 2024 endurance course', 'caseStudySupplements.brakeSim.sections[0].items[5].value'), laps: text('Simulated laps', `${page}.chapters[1].detailParagraphs[0]`), late: text('After three warm-up laps', `${page}.summary[1][1]`) },
        say: text('The thermal result covers 22 simulated laps, with the first three laps excluded from the working-temperature assessment.', 'caseStudySupplements.brakeSim.sections[0].items[0].value') },
    ],
    // (the disc turns slowly on after the last braking and comes to a stand only when the pads are off: it is never heated while it stands)
    // (the caliper comes and goes past the stage's edge on a wide stage: it is there only once, and only while, it is inside)
    clear: [{ parts: mount, out: [-0.2, -0.1], in: [0.7, 1.7] }, { parts: caliperAll, out: [-0.2, -0.1], in: [1.45, 2.0] }, { parts: ghosted, out: [-0.2, -0.1], floor: 0.2 }, { parts: mount, out: [17.6, 18.5] }, { parts: caliperAll, out: [17.5, 17.9] }],
    channels: channels(long, { ...alone, spin: turning(laps, { up: [1.0, 2.6], by: 17.6, down: 1.3 }), clamp: pressing([...brakings, ...final].map(([, a, b]) => [a, b])), air: [[0, 1], [17.4, 1], [17.9, 0]],
      caliper: [[0, 1], [0.4, 1], [2.1, 0], [17.5, 0], [19.2, 1]], mount: [[0, 1], [0.4, 1], [2.1, 0], [17.5, 0], [19.0, 1]] }),
  };
  return { heatIn, live, clocks: { heatIn: time, live: laps } };
}

// ---- the drawing: two kinds of its own beside the toolkit's ----
//   kind: 'heat'  the one scale, from the ambient temperature to 800, its needle at the rotor's own colour (beat.tints[0])
//   kind: 'live'  the course with the car on it, over the temperature, drawn as far as the run has gone
const words = (value) => (value && typeof value === 'object' ? value.text : value) || '';
const SCALE = 156, BROAD = 0.89; // (the scale's width on a narrow stage, px; the brake's width for its height as these beats see it)

// How much of the run the picture shows, in laps: OPENING at first, so that a braking is wide enough to be seen, and from there on as much as
// keeps `now` a little inside, up to all of it.
const OPENING = 0.5;
export const shownLaps = (s) => { const past = (s / LAP / 0.88 - OPENING) / 0.03; return Math.min(LAPS, OPENING + 0.03 * (past > 40 ? past : Math.log1p(Math.exp(past)))); };
// The room beside the words (wide) or under the model (narrow) that the curve takes; and there, where the scale stands.
export function liveRoom(zone, width, height) {
  if (zone.caption) {
    const x = Math.round(zone.captionX + zone.caption + zone.gap), free = width - x - zone.gutter, w = Math.round(Math.min(free * 0.48, zone.height * 0.95)), h = Math.round(Math.min(zone.height, w * 0.86 + 30));
    return { w, panel: { kind: 'live', x, y: Math.round(zone.y + (zone.height - h) / 2), w, h } };
  }
  // (the model at the left, as large as leaves the scale its place at its right; the curve under both)
  const left = zone.left ?? 20, most = width - 2 * left - SCALE - 14, top = Math.round(Math.min(height * (height < 330 ? 0.38 : width > 600 ? 0.52 : 0.42), most / BROAD + 8)), side = Math.round(Math.min(most, (top - 5) * BROAD));
  return { w: 0, panel: { kind: 'live', x: left, y: top + 8, w: width - 2 * left, h: height - top - 14, scale: { x: left + side + 14, y: Math.round(top / 2) - 6 } }, rest: { ...zone, x: left - 6, y: 5, width: side + 6, height: top - 5 } };
}

export function withHeat(base) {
  const mine = (beat) => (beat.overlays || []).filter(({ kind }) => kind === 'heat' || kind === 'live');
  return Object.freeze({
    strings: (beat) => [...base.strings(beat), ...mine(beat).flatMap(({ kind, say, labels }) => [...Object.entries(labels || {}), ...(say ? [['say', say]] : [])].map(([name, own]) => ({ field: `overlay:${kind}:${name}`, ...own })))],
    say: (beat) => [...base.say(beat), ...mine(beat).filter(({ say }) => say).map(({ say }) => words(say))],
    conflicts(timeline, tools = {}) {
      const found = [...base.conflicts(timeline, tools)], moves = tools.cameraMoves?.(timeline) || [];
      for (const beat of timeline.beats) for (const { kind, draw, out } of mine(beat)) {
        const say = (message) => found.push(`${beat.id}: ${message}`);
        if (!draw || !out || !(draw[0] >= beat.start && draw[1] > draw[0] && out[0] > draw[1] && out[1] > out[0] && out[1] <= beat.end)) { say(`its ${kind} has no draw and out inside the beat`); continue; }
        for (const [a, b] of moves) if (Math.min(b, out[0]) - Math.max(a, draw[1]) > 1e-6) say(`the camera moves while its ${kind} is read`);
        if (!beat.tints?.length) say(`its ${kind} has no coloured part to go with`);
        if (kind === 'live' && beat.camera.panel !== 'live') say('its curve has no room (camera.panel: \'live\')');
      }
      return found;
    },
    director: (context) => heatDirector(base, context),
  });
}

function heatDirector(base, context) {
  const { timeline, before } = context, SVG = 'http://www.w3.org/2000/svg';
  // The toolkit's own even colour, laid on the metal.
  const inner = base.director({ ...context, dressed: (material, key, hook) => (key !== 'tour-tint' ? context.dressed(material, key, hook) : context.dressed(material, 'tour-heat', (shader) => {
    hook(shader);
    if (!FLAT.test(shader.fragmentShader)) return; // (the toolkit's own way of colouring then)
    shader.uniforms.uHeatMetal = { value: METAL[material.name] || 0.6 };
    shader.fragmentShader = shader.fragmentShader.replace(FLAT, ON_METAL).replace('void main() {', 'uniform float uHeatMetal;\nvoid main() {');
  })) });
  const make = (name, attributes, parent) => { const node = document.createElementNS(SVG, name); for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value); parent?.append(node); return node; };
  const set = (node, values) => { for (const [name, value] of Object.entries(values)) { const text = typeof value === 'number' ? value.toFixed(1) : value; if (node.getAttribute(name) !== text) node.setAttribute(name, text); } return node; };
  const fade = (node, value) => { const text = String(Math.round(1000 * clamp01(value)) / 1000); if (node.style.opacity !== text) node.style.opacity = text; return node; };
  const letter = (node, value) => { if (node.textContent !== value) node.textContent = value; return node; };
  const id = `tour-heat-${Math.random().toString(36).slice(2, 8)}`, layer = make('g', { class: 'tour-heat' }); before.parentNode.insertBefore(layer, before);
  const groups = new Map(); let painted = [], bar = '';
  // One overlay's nodes by name, made when first asked for, in the order of the picture.
  function sheet(key) {
    let own = groups.get(key);
    if (!own) { const group = make('g', { 'data-tool': key.split(':')[1] }, layer), named = new Map(); groups.set(key, own = { group, node: (name, tag, attributes = {}, parent = group) => named.get(name) || (named.set(name, make(tag, attributes, parent)), named.get(name)) }); }
    return own;
  }
  const hex = (rgb) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`, widths = new Map();
  const wide = (node) => { const key = `${node.getAttribute('class')}|${node.textContent}`; if (!widths.has(key)) widths.set(key, node.getComputedTextLength() || node.textContent.length * 6.2); return widths.get(key); };

  // The scale, where every tour has its legend: over the words, or at the top of a narrow stage.
  function paintScale(own, item, beat, t, still, narrow) {
    const f = drawnAt(item.draw, t, still) * leftAt(item.out, t), { group, node } = own; fade(group, f);
    if (!(f > 0)) return;
    if (!bar) { const canvas = document.createElement('canvas'), n = 200, pen = (canvas.width = n, canvas.height = 1, canvas.getContext('2d', { willReadFrequently: true })), row = pen.createImageData(n, 1); for (let i = 0; i < n; i++) { rampColour(HEAT.ramp, [0, 1], i / (n - 1)).forEach((v, c) => { row.data[4 * i + c] = Math.round(v * 255); }); row.data[4 * i + 3] = 255; } pen.putImageData(row, 0, 0); bar = canvas.toDataURL('image/png'); }
    const { x, y } = context.panelOf(beat)?.scale || context.legendPlace(narrow, beat), W = narrow ? SCALE : 190, top = y + 8, at = (value) => x + W * (value - HEAT.range[0]) / (HEAT.range[1] - HEAT.range[0]), { value, colour } = tintAt(beat.tints[0], t, still), label = { class: 'tour-legend-label' };
    set(letter(node('title', 'text', { class: 'tour-legend-label' }), words(item.label)), { x, y });
    set(node('bar', 'image', { preserveAspectRatio: 'none', href: bar }), { x, y: top, width: W, height: 8 }); set(node('edge', 'rect', { class: 'tour-legend-bar', fill: 'none' }), { x, y: top, width: W, height: 8 });
    const [a, b] = item.band.map(at); set(node('band', 'path', { fill: 'none', stroke: '#111316', 'stroke-width': 1.4 }), { d: `M${a.toFixed(1)} ${top + 11}v3H${b.toFixed(1)}v-3` });
    set(letter(node('band-label', 'text', { ...label, 'text-anchor': 'middle' }), words(item.labels.band)), { x: (a + b) / 2, y: top + 26 });
    set(letter(node('low', 'text', label), `${HEAT.range[0]}°C`), { x, y: top + 26 }); set(letter(node('high', 'text', { ...label, 'text-anchor': 'end' }), `${HEAT.range[1]}°C`), { x: x + W, y: top + 26 });
    const d = `M${at(value).toFixed(1)} ${(top - 2.5).toFixed(1)}v13`; set(node('halo', 'path', { fill: 'none', stroke: '#fff', 'stroke-width': 5 }), { d }); set(node('needle', 'path', { fill: 'none', stroke: '#111316', 'stroke-width': 2 }), { d });
    painted.push({ kind: 'heat', f, value, x, y, width: W, at: at(value), colour });
  }

  // The course with the car on it, over the temperature. The shaded stretches are the lap's brakings; the dot is now.
  const SHADE = { style: 'fill:#505b66;fill-opacity:.3' }, TICKS = [[0], [0.5, 1.35], [1, 4.4], [2, 4.4], [3], [5], [10], [15], [20], [22]]; // (lap, and up to how many laps in the picture its number stands)
  function paintLive(own, item, beat, t, still) {
    const panel = context.panelOf(beat), f = drawnAt(item.draw, t, still), left = leftAt(item.out, t), { group, node } = own; fade(group, f * left);
    if (!panel || !(f * left > 0)) return;
    const s = item.time.at(t), now = s / LAP, all = shownLaps(s), small = panel.h < 170, colour = tintAt(beat.tints[0], t, still).colour;
    // The brakings are shaded as long as the laps are wide enough for them.
    const strip = 1 - smooth((all - 1.25) / 1.9), seen = smooth(2 * strip - 1), title = { class: 'tour-plot-label' }, tick = { class: 'tour-plot-label tour-plot-tick' };
    const track = trackRoom(panel, small), ys = small ? [AMBIENT, 200, 400] : [AMBIENT, 100, 200, 300, 400, 500], x0 = panel.x + 26, x1 = panel.x + panel.w - 8, foot = panel.y + panel.h - (small ? 30 : 32), px = (lap) => x0 + (x1 - x0) * lap / all;
    const roof = track.foot + (small ? 14 : 24), py = (value) => foot - (foot - roof) * (value - AMBIENT) / (500 - AMBIENT);
    const clip = set(node('clip', 'rect', {}, node('clips', 'clipPath', { id: `${id}-${beat.index}`, clipPathUnits: 'userSpaceOnUse' })), { x: x0, y: panel.y, width: Math.max(0, x1 - x0), height: Math.max(0, foot - panel.y) }), inside = { 'clip-path': `url(#${id}-${beat.index})` }; void clip;
    // what stands still: the band, the grid, the axes
    set(node('band', 'rect', { fill: '#0072bd', 'fill-opacity': 0.11 }), { x: x0, y: py(item.band[1]), width: x1 - x0, height: py(item.band[0]) - py(item.band[1]) });
    // the brakings, as far as the run has gone
    const shade = []; for (let lap = 0; lap <= Math.min(LAPS - 1, Math.floor(now)); lap++) for (const [a, b, kJ] of BRAKED) if (kJ > 0 && lap * LAP + a < s) shade.push([px(lap + a / LAP), px(Math.min(now, lap + b / LAP))]);
    const bars = (top, height) => shade.map(([a, b]) => `M${a.toFixed(1)} ${top.toFixed(1)}H${Math.max(b, a + 0.8).toFixed(1)}v${height.toFixed(1)}H${a.toFixed(1)}Z`).join('');
    fade(set(node('braking', 'path', { ...SHADE, ...inside }), { d: seen ? bars(roof, foot - roof) : '' }), seen);
    set(node('grid', 'path', { class: 'tour-plot-grid' }), { d: ys.slice(1).map((value) => `M${x0} ${py(value).toFixed(1)}H${x1}`).join('') });
    set(node('axes', 'path', { class: 'tour-plot-axis' }), { d: `M${x0} ${roof.toFixed(1)}V${foot}H${x1}` });
    for (const value of ys) set(letter(node(`y-${value}`, 'text', { ...tick, 'text-anchor': 'end' }), String(value)), { x: x0 - 5, y: py(value) + 4 });
    for (const [lap, till = 99] of TICKS) { const on = lap <= all + 0.02 ? smooth((till - all) / Math.min(0.8, till / 4)) * (lap ? smooth((px(lap) - x0 - 12) / 8) : 1) : 0; fade(set(letter(node(`x-${lap}`, 'text', { ...tick, 'text-anchor': 'middle' }), String(lap)), { x: px(lap), y: foot + 13 }), on); }
    set(letter(node('laps', 'text', { ...title, 'text-anchor': 'end' }), words(item.labels.laps)), { x: x1, y: foot + 28 });
    // the curve
    const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    const { rotor } = RUN, till = rotor.before(s), curve = []; for (let i = 0; i <= till; i++) curve.push([px(rotor.x[i] / LAP), py(rotor.y[i])]); curve.push([px(now), py(rotor.at(s))]);
    set(node('curve', 'path', { class: 'tour-plot-curve', 'stroke-linejoin': 'round' }), { d: line(curve) }).style.strokeWidth = `${mix(1.9, small || panel.w < 400 ? 0.9 : 1.15, smooth((all - 1) / 8)).toFixed(2)}px`;
    // the names; the laps that count, from the fourth on
    set(letter(node('title', 'text', { class: 'tour-plot-label tour-plot-title' }), `${words(item.label)}, °C`), { x: panel.x, y: roof - (small ? 4 : 10) });
    // (over the band, a little before now: there the curve never comes)
    set(letter(node('band-title', 'text', { ...title, 'text-anchor': 'end' }), words(item.labels.band)), { x: x1 - 0.15 * (x1 - x0), y: py(item.band[1]) - (small ? 5 : 8) });
    const late = smooth((all - 9) / 5), x3 = px(3); fade(set(node('late-line', 'path', { class: 'tour-plot-ideal' }), { d: `M${x3.toFixed(1)} ${roof.toFixed(1)}V${foot}` }), late);
    fade(set(letter(node('late', 'text', tick), words(item.labels.late)), { x: x3 + 6, y: foot - (small ? 5 : 9) }), late);
    // now
    const n = [px(now), py(rotor.at(s))];
    fade(set(node('now', 'path', { stroke: '#8a949d', 'stroke-width': 1, fill: 'none' }), { d: `M${n[0].toFixed(1)} ${n[1].toFixed(1)}V${foot}` }), seen);
    set(node('dot-halo', 'circle', { r: 7, fill: '#fff' }), { cx: n[0], cy: n[1] }); set(node('dot', 'circle', { r: 5, stroke: '#111316', 'stroke-width': 1.5 }), { cx: n[0], cy: n[1], fill: hex(colour) });
    // where that is on the course: the same dot, never away; its word rests while the laps run by and goes when the run is over
    const doing = item.words.find((one) => t < one.to) || item.words.at(-1), told = item.told(t), pace = (item.car.at(t + 0.01) - item.car.at(t - 0.01)) / 0.02, fast = smooth((pace / LONG - 0.35) / 0.25);
    const map = paintTrack(own.tools ||= { node, set, fade, letter }, panel, small, Object.fromEntries(['course', 'braking', 'cornering', 'straight'].map((name) => [name, words(item.labels[name])])),
      { far: item.car.at(t), pace, fast, lap: Math.floor(now + 1e-9), laps: LAPS, brakings: ZONES, colour: hex(colour), kmh: 3.6 * speedAt(s), word: doing.word, told });
    painted.push({ kind: 'live', word: told > 0.5 ? doing.word : '', told, fast, map, f: f * left, s, laps: now, all, strip: seen, panel, plot: { x: x0, y: roof, w: x1 - x0, h: foot - roof }, dot: n, temperature: rotor.at(s), low: ys[0], speed: speedAt(s), points: curve.length });
  }

  return {
    ...inner,
    room: (beat, zone, width, height) => (beat.camera?.panel === 'live' ? liveRoom(zone, width, height) : inner.room(beat, zone, width, height)),
    paint(state, camera, pose) {
      inner.paint(state, camera, pose); painted = [];
      const beat = state.free || state.ended ? null : context.beatAt(state.t), t = beat ? state.t - beat.start : 0, seen = new Set();
      if (beat) (beat.overlays || []).forEach((item, k) => {
        if (item.kind !== 'heat' && item.kind !== 'live') return;
        // (the engine has put the overlay's windows on the tour's clock)
        const key = `${beat.index}-${k}:${item.kind}`, own = sheet(key), timed = { ...item, draw: item.draw.map((v) => v - beat.start), out: item.out.map((v) => v - beat.start) }; seen.add(key);
        own.group.style.display = ''; if (item.kind === 'heat') paintScale(own, timed, beat, t, state.still, context.narrow()); else paintLive(own, timed, beat, t, state.still);
      });
      for (const [key, own] of groups) if (!seen.has(key)) own.group.style.display = 'none';
    },
    report: () => { const told = inner.report(); return { ...told, painted: [...(told.painted || []), ...painted] }; },
    dispose() { inner.dispose(); layer.remove(); },
  };
}
