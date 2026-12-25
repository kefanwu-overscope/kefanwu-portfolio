// The scanner tour's circuit beat, 15 s, between Homing and Calibration: the machine's own
// electrical parts lie down on a plane, the boards join them, the wires grow net by net from the supply on, the controller steps the motors,
// and the emergency stop cuts the motors' supply while the controller goes on stepping. Then everything goes back to its place.
import { cad } from './project-model-tour-scanner-rig-20261223.js';
import { PACKAGE } from './project-model-tour-scanner-parts-20261223.js';
import { FLAT_KIND, LAID_NODES, layout, onPlane } from './project-model-tour-scanner-circuit-20261224.js';

const DEG = Math.PI / 180, S = 0.00564567, text = (value, source) => Object.freeze({ text: value, source });
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] }), mm = (...values) => values.map((n) => n * S);
const flat = layout(FLAT_KIND), TALL = FLAT_KIND === 'tall', at = (u, v, h = 0) => cad(onPlane([u, v, h])), by = (name, du, dv, h = 0) => { const [u, v] = flat.places[name].at; return at(u + du, v + dv, h); };
// The whole plane, seen from above: its middle and how much of it the stage has to show, mm.
const PLANE = TALL ? { aim: at(11, -8), span: mm(276, 352) } : { aim: at(15, -30), span: mm(404, 268) };

// ---- when what happens, seconds into the beat ----
export const TIMES = Object.freeze({ clock: 0.6, step: 6.8, both: 7.5, stop: 11.0, back: 13.15, end: 15 });
const SPEED = 130, TURN = 0.5; // how fast the pulses run, mm/s; how fast the motors turn, turns a second (a picture of stepping, not its true rate)
const arrives = (net, from) => +(from + flat.nets[net].long / SPEED).toFixed(3), X_ON = arrives('step_3', TIMES.step), Y_ON = Math.max(arrives('step_1', TIMES.both), arrives('step_2', TIMES.both));
const DEAD = TIMES.stop + 0.34; // when the coils have no current any more
const pulses = (from) => [[0, 0], [from, 0], [TIMES.back + 0.6, +(SPEED * (TIMES.back + 0.6 - from)).toFixed(2), 'steady'], [14.2, +(SPEED * (TIMES.back + 0.6 - from)).toFixed(2)], [14.21, 0]];
const turns = (on) => [[0, 0], [on, 0], [on + 0.3, 0.15 * TURN, 'start'], [DEAD, +(0.15 * TURN + TURN * (DEAD - on - 0.3)).toFixed(4), 'steady'], [14.7, +(0.15 * TURN + TURN * (DEAD - on - 0.3)).toFixed(4)]];
export const CIRCUIT_CHANNELS = Object.freeze({
  laid: [[0, 0], [0.5, 0], [1.95, 1, 'steady'], [TIMES.back + 0.2, 1], [14.6, 0, 'steady']], // (once the rest of the machine has gone, and home before it is there again)
  circuit: [[0, 0], [TIMES.clock, 0], [TIMES.clock + 6.2, 6.2, 'steady'], [14.2, 6.2], [14.21, 0]], plane: [[0, 0], [TIMES.clock, 0], [TIMES.clock + 0.01, 1], [TIMES.back, 1], [TIMES.back + 0.4, 0], [14.21, 0]],
  pulseX: pulses(TIMES.step), pulseY: pulses(TIMES.both), data: pulses(TIMES.clock + 5.7), level: [[0, 0], [TIMES.step - 0.5, 0], [TIMES.step - 0.05, 1, 'steady'], [14.2, 1], [14.21, 0]],
  turnX: turns(X_ON), turnY: turns(Y_ON),
  live: [[0, 1], [TIMES.stop, 1], [TIMES.stop + 0.45, 0, 'steady'], [14.2, 0], [14.21, 1]], press: [[0, 0], [TIMES.stop - 0.14, 0], [TIMES.stop, 1]],
  // (the gantry goes to where the next beat finds it while it is away)
  lift: [[0, -88], [4, -88], [5, -14]], across: [[0, 2.4], [4, 2.4], [5, 100]],
});

// A part's name in a free place, with a thin line to the part where it does not stand beside it.
const name = (words, point, side, draw, more = {}) => ({ kind: 'mark', type: 'point', at: point, size: 0.01, weight: 0.01, tone: 'quiet', label: text(words, null), side, draw: [draw, draw + 0.35], out: [TIMES.back - 0.25, TIMES.back + 0.1], ...more });
const led = (words, points, side, draw, more = {}) => ({ kind: 'mark', type: 'path', points, tone: 'leader', casing: 2, labelAt: 'end', label: text(words, null), side, draw: [draw, draw + 0.35], out: [TIMES.back - 0.25, TIMES.back + 0.1], ...more });
// (a phone with a short window: the plane is so small there that the stop's name would run into the supply's; the sentence names it)
const SHORT = TALL && Boolean(globalThis.matchMedia?.('(max-height: 680px)')?.matches);
const NAMES = TALL ? [
  name('Power supply', by('supply', -40, -52, 30), 'above', 1.8), ...(SHORT ? [] : [led('Emergency stop', [by('stop', -12, -10, 70), by('stop', -20, -25, 72)], 'left', 2.0)]),
  led('Driver', [by('driver_3', -2, -10, 18), by('driver_3', -16, -33, 18)], 'left', 2.5), name('Controller', by('controller', 34, 14, 0), 'right', 2.7), name('Sensor', by('sensor', 0, 3, 0), 'below', 2.2),
] : [
  name('Power supply', by('supply', 0, -52, 30), 'above', 1.8), name('Fuse', by('main_fuse', 0, -34, 6), 'above', 1.9), name('Emergency stop', by('stop', 38, -14, 30), 'right', 2.0), name('Converter', by('converter', 34, 2, 10), 'right', 2.1),
  led('Stepper driver', [by('driver_1', -1, -10, 18), by('driver_1', -23, -41, 18)], 'left', 2.5), name('Controller', by('controller', 33, 13, 0), 'right', 2.7), name('Sensor', by('sensor', 0, 10, 0), 'below', 2.2),
];

export const CIRCUIT_BEAT = Object.freeze({
  id: 'circuit', eyebrow: 'Circuit',
  title: text('Circuit design', 'caseStudyData.scanner.summary[0][1]'),
  line: text('Three DRV8825 drivers, each on its own mini breadboard, take STEP and DIR from the controller; the emergency stop cuts their 12 V while the controller stays live.', 'caseStudySupplements.scanner.sections[0].items[4].value'),
  phoneLine: text('Three DRV8825 drivers, each on its own mini breadboard, take STEP and DIR from the controller.', 'caseStudySupplements.scanner.sections[0].items[4].value'),
  leader: null, duration: TIMES.end, travel: [0, 0.001], caption: [1.7, 13.5], hold: 10.7,
  camera: { ...view(0, 62), ...PLANE, lens: 14, phoneSpan: PLANE.span,
    path: [
      { t: 0.001, ...view(-18, 17), aim: cad([80, 95, 150]), span: mm(290, 182), margin: 1.08, lens: 14, phoneSpan: mm(262, 230), phoneShift: mm(24, 0) }, // (Homing's last view)
      { t: TALL ? 0.85 : 0.95, ...view(-9, 42), aim: at(TALL ? -28 : 4, TALL ? -52 : -88, TALL ? 84 : 100), span: TALL ? mm(470, 517) : mm(600, 396), margin: 1.04, lens: 14, phoneSpan: mm(470, 517) }, // (wide enough for what is in the air)
      { t: TALL ? 2.1 : 1.75, ...view(-1.2, 61), ...PLANE, margin: 1.04, lens: 14, phoneSpan: PLANE.span }, { t: 13.2, ...view(1.2, 63), ...PLANE, margin: 1.04, lens: 14, phoneSpan: PLANE.span },
      { t: 14.05, ...view(-58, 52), aim: cad([230, 92, 140]), span: TALL ? mm(440, 540) : mm(680, 450), margin: 1.04, lens: 14, phoneSpan: mm(440, 540) },
      { t: 15, ...view(-126, 44), aim: cad([240, 140, 95]), span: mm(660, 470), margin: 1.04, lens: 14, phoneSpan: mm(560, 560) }, // (Calibration's first view)
    ] },
  pose: [], lines: [], overlays: NAMES, clear: [{ parts: PACKAGE.filter((part) => !LAID_NODES.includes(part)), out: [0.05, 0.5], in: [14.6, 15], dissolve: true }],
});
