// Three beats of the brake rotor's tour (seven-tours-20261223), in a module of their own: the rotor's versions, each with its mass and what
// became of it; the waterjet, from the whole clamped plate to the disc lifted out of it; and the surface grinder.
// project-model-tour-brakeSim-20261223.js gives them its helpers and puts them in their places. Words are the page's own, each with its field.
// What is recorded and what is schematic: tools/model-tour/README.md, "The brake rotor's tour".
import { CUTTING, MIDDLE } from './project-model-tour-brake-cut-20261223.js';
import { DISC, PASS } from './project-model-tour-surface-grinder-20261223.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const text = (value, source) => Object.freeze({ text: value, source });
const PAGE = 'caseStudySupplements.brakeSim.sections', ITERATIONS = `${PAGE}[5].items`, MAKING = `${PAGE}[6].items`;

// ---- The versions ----
// Which of the kit's six discs stand on the stage, by their place in its list: the Mk.7's, the diamond pattern, the 540 small holes, the design review's and V3.
// (The sixth, a fallback, has no reason of its own but its weight, and in six and a half seconds the others are read better without it; it is on the page.)
export const SHOWN_VERSIONS = Object.freeze([0, 1, 2, 4, 5]);
// [the second its words stand from, its mass, what became of it: the line, and what the line leaves open]
const became = (from, item, mass, ...lines) => ({ from, mass: text(`${mass} lb`, `${ITERATIONS}[${item}].value`), lines: lines.map((line) => text(line, `${ITERATIONS}[${item}].value`)) });
export const VERSIONS_SHOWN = Object.freeze([
  became(0, 2, '1.39', 'Starting point'),
  became(0.9, 3, '1.09', 'Hard to make'),
  became(1.98, 4, '1.03', 'Holes were too small'),
  became(3.23, 6, '1.07', '72 larger round holes'),
  became(4.48, 7, '1.09', 'Current design', 'Lower stress'),
]);
// The kit's place on its way through them: [seconds, version], still between two pairs. (At -1 the last goes back to the first, by the same line.)
export const CHANGES = Object.freeze([[0, -1], [0.25, 0, 'steady'], [0.75, 0], [1.03, 1, 'steady'], [1.83, 1], [2.11, 2, 'steady'], [3.08, 2], [3.36, 3, 'steady'], [4.33, 3], [4.61, 4, 'steady']]);

// ---- The grinder: how many strokes, and what of the machine stands there ----
// (the kit's stroke slows down towards both ends, where the wheel is off the disc; here the table runs level and turns quickly, so that most of a stroke
// is spent on the iron. `p` is still the pass, and each still ends where the kit has it.)
export const STROKES = 8; // (a time lapse: the kit's own fifteen strokes are not wanted; how many it took is not recorded)
const LEVEL = 0.16, level = (u) => (u < LEVEL ? u * u / (2 * LEVEL) : u > 1 - LEVEL ? 1 - LEVEL - (1 - u) * (1 - u) / (2 * LEVEL) : u - LEVEL / 2) / (1 - LEVEL);
const stroke = (p) => { const k = Math.min(Math.floor(p), STROKES - 1), u = p - k; return u >= PASS.share ? p : k + PASS.share * Math.acos(clamp(1 - 2 * level(u / PASS.share), -1, 1)) / Math.PI; };
// Whole, in all its colours, on its floor; as the view goes in (`near`) what is far from the wheel goes white, and the splash tray, the blue saddle and the
// floor go: the tray first, so that nothing is seen through it for long.
export const grinderShown = (upright) => ({ channels: { pass = 0, lift = 0, wheel = 0, grinder = 0, ground = 0, shade = 1, aside = 0, near = 0 } }) => {
  const [a, b] = upright ? [230, 400] : [190, 340], first = clamp(near / 0.4);
  return { pass: stroke(pass), lift: Math.max(0.05, lift), spin: wheel, // (the wheel's lowest point runs in the face's own plane, a hair over it)
    machine: grinder, guard: 1, tray: 1 - first, floor: 1 - first, rest: 1 - near, disc: ground, shade, aside: [-95 * aside, -150 * aside], fade: [2200 + (a - 2200) * near, 3000 + (b - 3000) * near] };
};

// ---- The finished disc leaves before the plate comes ----
// `out` over 1: how far on its way up out of the picture, mm over its place.
export const LEAVES = 340;
export const leaving = (out) => LEAVES * clamp(out - 1) ** 2;

// ---- The beats ----
// tools: the tour module's helpers and joints (see its call). Times are seconds from each beat's start.
export function makingBeats({ at, mm, upright = false, view, light, channels, JOIN, FACE_ON, SHOP_LIGHT, ALONE, on }) {
  // (the words under the disc are 91 px tall on every stage: high enough in the picture for the lowest ones, 340 px beside the words and 250 px over them)
  const NOTED = { ...FACE_ON, aim: at(0, 0, upright ? -52 : -34), span: mm(214, 272), phoneSpan: mm(206, 300) }, LONG = 6.5, AS_CUT = 1.9;
  const VERSIONS = {
    id: 'versions', eyebrow: 'Iterations',
    title: text('Design iterations', `${PAGE}[5].title`),
    line: text('Versions were dropped because their temperature was wrong or because they were hard to make.', `${ITERATIONS}[1].value`),
    leader: null, duration: LONG, travel: [0, 0.001], caption: [0.45, 6.1], hold: 5.5,
    camera: { ...NOTED, fit: [], margin: 1, path: [{ t: 0.001, ...FACE_ON }, { t: 0.5, ...NOTED, hold: 5.45 }, { t: LONG, ...FACE_ON }] },
    light: light(LONG, SHOP_LIGHT), pose: [], lines: [],
    overlays: [{ kind: 'reading', needs: 'rotor-versions', at: at(0, 0, upright ? -113 : -109), label: text('Rotor mass', 'caseStudyData.brakeSim.engineering.checks[0][0]'), values: VERSIONS_SHOWN.map(({ from, mass }) => [from, mass]),
      labels: Object.fromEntries(VERSIONS_SHOWN.flatMap(({ lines }, k) => lines.map((line, i) => [`note${k}${i ? '-more' : ''}`, line]))), notes: VERSIONS_SHOWN.map(({ from, lines }, k) => [from, lines.map((unused, i) => `note${k}${i ? '-more' : ''}`)]),
      draw: [0.25, 0.5], out: [5.8, 6.05] }],
    channels: channels(LONG, { ...ALONE, versions: [[0, 1]], version: CHANGES.map((key) => [...key]) }),
  };

  const [, RIM_END] = CUTTING.rim, OUT = RIM_END + 0.12, END = RIM_END + 3.2, last = OUT + 2.75, GONE = 0.49; // (GONE: the finished disc has left the picture)
  const PLATE = { ...view(-45, 43), aim: on(0, -6, 0), span: mm(334, 252), phoneSpan: mm(290, 352), lens: 17 };
  const WHOLE = { aim: on(MIDDLE[0] - 40, MIDDLE[1] + 170, 235), lens: 28 };
  const CUT_OUT = {
    id: 'waterjet', eyebrow: 'Waterjet',
    title: text('Waterjet', `${MAKING}[0].label`),
    line: text('The rotor is cut on a waterjet.', `${MAKING}[0].value`),
    leader: null, duration: END, travel: [0, 0.001], caption: [1.5, END - 1], hold: 11.15,
    // (the finished disc goes up out of the picture; while the stage is empty the view goes to the machine, so that it comes in whole, with its plate, clamped;
    // then close to the plate, and up with the disc)
    camera: { ...PLATE, fit: [], margin: 1,
      path: [
        { t: 0.001, ...JOIN.disc },
        { t: GONE, ...JOIN.disc, stop: true },
        { t: GONE + 0.02, ...view(-51, 17.5), ...WHOLE, span: mm(3050, 2890), phoneSpan: mm(3200, 3300), stop: true },
        { t: 2.3, ...view(-49, 19), ...WHOLE, span: mm(2800, 2660), phoneSpan: mm(2960, 3060) },
        { t: 3.55, ...PLATE },
        { t: RIM_END + 0.1, ...view(-38, 47), aim: on(0, -2, 0), span: mm(320, 242), phoneSpan: mm(276, 336), lens: 17 },
        { t: RIM_END + 1.7, ...view(-30, 37), aim: 'lift', span: mm(270, 250), phoneSpan: mm(240, 280), lens: 16, follow: { smooth: 0.08 } },
        { t: END, ...JOIN.disc },
      ] },
    // (the disc as it was cut stands up out of the softbox's light: more of the room's, or it goes from plate grey to near black)
    light: light(END, { ...SHOP_LIGHT, environment: [[0, 1.1], [OUT + 0.9, 1.1], [OUT + 1.9, AS_CUT]] }), pose: [], lines: [],
    overlays: [{ kind: 'edge', foot: true, draw: [0, 0.2], out: [RIM_END + 1.3, RIM_END + 1.5] }],
    channels: channels(END, { ...ALONE,
      disc: [[0, 1], [GONE, 1], [GONE + 0.0001, 0]], out: [[0, 1], [0.03, 1], [GONE, 1.96, 'steady'], [GONE + 0.0001, 0], [OUT, 0], [last, 1, 'steady']],
      cut: [[0, 0], [END - 0.001, END - 0.001, 'steady']], piece: [[0, 0], [GONE, 0], [GONE + 0.42, 1], [OUT + 1.5, 1], [OUT + 1.5001, 0]], dull: [[0, 0], [OUT + 1.5, 0], [OUT + 1.5001, 1]],
      tank: [[0, 0], [GONE, 0], [GONE + 0.42, 1], [OUT + 0.35, 1], [OUT + 1.2, 0]], bridge: [[0, 0], [GONE + 0.02, 0], [GONE + 0.46, 1], [2.25, 1], [2.9, 0]], nozzle: [[0, 0], [GONE + 0.02, 0], [GONE + 0.46, 1], [OUT + 0.45, 1], [OUT + 0.95, 0]], close: [[0, 0], [2.15, 0], [3.3, 1]] }),
  };

  const DONE = 11.6, FIRST_STROKE = 2.7, LAST_STROKE = 8.85;
  const GROUND = {
    id: 'grinding', eyebrow: 'Grinding',
    title: text('Grinding', `${MAKING}[1].label`),
    line: text('The rotor is surface-ground, specified at 0.187\u00a0±0.002 in thick, faces parallel within 0.001 in.', `${MAKING}[1].value`),
    leader: null, duration: DONE, travel: [0, 0.001], caption: [1.9, DONE - 1.4], hold: 6.2,
    // (the disc is laid on the magnetic chuck as the machine comes in round it, whole and on its floor; then to the wheel, the chuck and the disc from the
    // front. The view goes a small part of the way with the table, so that it is the table that is seen to run, under a wheel that stays: rig.points.grind;
    // on a phone from higher up, or the wheel's guard fills the picture)
    camera: { ...view(-63, 27), lens: 18, fit: [], aim: 'grind', span: mm(430, 238), phoneSpan: mm(396, 300), margin: 1,
      path: [
        { t: 0.001, ...JOIN.disc },
        { t: 1.3, ...view(-57, 15), aim: at(20, 40, -196), span: mm(1900, 1960), phoneSpan: mm(1880, 2000), lens: 24 },
        { t: 2.55, ...view(-58, 16), aim: at(20, 40, -190), span: mm(1800, 1860), phoneSpan: mm(1800, 1900), lens: 24 },
        { t: 4.3, ...view(-65, 25), phone: view(-65, 32), aim: 'grind', span: mm(480, 280), phoneSpan: mm(410, 350), follow: { smooth: 0.1 } },
        { t: 8.8, ...view(-61, 26), phone: view(-61, 33), aim: 'grind', span: mm(470, 276), phoneSpan: mm(400, 342), follow: { smooth: 0.1 } },
        { t: 10.4, ...view(-40, 22), aim: 'grind', span: mm(330, 250), phoneSpan: mm(256, 280), follow: { smooth: 0.1 } },
        { t: DONE, ...JOIN.disc },
      ] },
    // (while the disc flies its face leans to the softbox, which would wash it out)
    light: light(DONE, { ...SHOP_LIGHT, environment: [[0, AS_CUT], [0.3, AS_CUT], [0.9, 1.1]], softbox: [[0, 1], [0.4, 0.6], [1.2, 0.6], [2.2, 1], [9.5, 1], [10.1, 0.55], [10.8, 0.6], [DONE, 1]] }), pose: [], lines: [],
    overlays: [{ kind: 'edge', foot: true, draw: [2.7, 3.0], out: [9.9, 10.2] }],
    channels: channels(DONE, { ...ALONE,
      dull: [[0, 1], [1.65, 1], [1.6501, 0]], disc: [[0, 0], [9.4, 0], [9.4001, 1]], ground: [[0, 0], [1.35, 0], [1.6, 1], [9.4, 1], [9.4001, 0]], off: [[0, 1], [0.05, 1], [1.35, 0], [9.45, 0], [DONE, 1, 'steady']],
      spin: [[0, 0], [9.4, 0], [9.4001, -120]], grinder: [[0, 0], [0.62, 0], [1.2, 1], [9.3, 1], [10.1, 0]], near: [[0, 0], [2.6, 0], [3.9, 1]],
      aside: [[0, 1], [1.6, 1], [2.6, 0]], pass: [[0, 0], [FIRST_STROKE, 0], [LAST_STROKE, STROKES, 'steady']], lift: [[0, 46], [1.4, 46], [2.5, 0], [LAST_STROKE, 0], [9.7, 46]], wheel: [[0, 0], [DONE, DONE * 218, 'steady']], shade: [[0, 1], [8.95, 1], [9.3, 0]] }),
  };
  return Object.freeze({ versions: VERSIONS, waterjet: CUT_OUT, grinding: GROUND });
}
