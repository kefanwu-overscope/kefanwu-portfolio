// The line follower's model tour (2026-12-27), on the shared engine (project-model-tour-20261221.js) and renderer. Two chapters: Design (the two
// cars built in two weeks, the ballast wing, sensing, the circuit, steering, the sharp corner, the chassis' analysis) and Fabrication (the printed
// parts and the rest of the car go together, the lap). The rig is project-model-tour-line-rig-20261227.js, the live pictures project-model-tour-line-live-20261227.js. Words on stage are the
// page's own, each with the field it is read from. What is recorded and what is illustrated: tools/line-follower-20261227/README.md.
import { UNIT as U } from './line-follower-frame-20261227.js';
import { toolkit } from './project-model-tour-toolkit-20261223.js';
import { GROUP } from './project-model-tour-line-data-20261227.js';
import { line, withLive } from './project-model-tour-line-live-20261227.js';
import { BUILD, BUILT, CORNER_LONG, LAP, LOG_LONG, RESTING, RIG, SCALE, WIRED, floorAt, homeAt, unitOf } from './project-model-tour-line-rig-20261227.js';

const DEG = Math.PI / 180, CUT = 0.001, PAGE = 'caseStudyData.lineFollower.', MORE = 'caseStudySupplements.lineFollower.sections';
const text = (value, source) => Object.freeze({ text: value, source });
// A view from az degrees round the car (0 from its front, negative from its right) and el degrees up; spans in millimetres.
const view = (az, el) => ({ dir: [Math.sin(az * DEG) * Math.cos(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG)] });
const see = (az, el, at, wide, high, phone = null, more = {}) => ({ ...view(az, el), aim: floorAt(...at), span: [wide * U, high * U], margin: 1, lens: 14, ...(phone ? { phoneSpan: [phone[0] * U, phone[1] * U] } : {}), ...more });

// ---- parts, by the package's groups ----
const NAMES = Object.keys(GROUP), of = (...groups) => NAMES.filter((name) => groups.includes(GROUP[name]));
const TOUR_ONLY = ['first', 'scale', 'array4'], CAR = NAMES.filter((name) => !TOUR_ONLY.includes(GROUP[name])), WING = of('wing'), LIGHT = CAR.filter((name) => !WING.includes(name));
const SHARED = of('wheel_left', 'wheel_right', 'motor_left', 'motor_right', 'clamps', 'controller', 'driver_left', 'driver_right', 'breadboard'), FIRST = [...of('first'), ...SHARED], ARRAYS = of('array_left', 'array_right');
const grain = (parts, out, back) => ({ parts, ...(out ? { out } : { out: [-0.2, -0.1] }), ...(back ? { in: back } : {}), dissolve: true });

// ---- the channels, beat after beat: each starts from what the one before it left ----
const now = { ...RESTING };
function run(duration, own = {}) {
  const channels = {};
  for (const name of RIG.channels) {
    const keys = [...(own[name] || [])];
    if (!keys.length || keys[0][0] > 0) keys.unshift([0, now[name]]);
    if (keys.at(-1)[0] < duration) keys.push([duration, keys.at(-1)[1]]);
    channels[name] = keys; now[name] = keys.at(-1)[1];
  }
  return channels;
}
const at = (t, before, after) => [[0, before], [t, before], [+(t + CUT).toFixed(3), after]]; // changed at one moment, while nobody sees it
const TURN = (mm) => mm; // a wheel's way is given in the millimetres it rolls

const FULL = [0, -52.7, 22];
const JOIN = Object.freeze({
  rolled: see(-40, 27, FULL, 300, 200, [262, 240]),
  weighed: see(-16, 33, [0, -80, 45], 430, 300, [300, 380]),
  rear: see(-146, 24, [0, -30, 22], 320, 205, [246, 230]),
  geared: see(-152, 27, [0, -32, 30], 330, 220, [250, 250]),
  sensing: see(-8, 34, [0, -146, 18], 225, 140, [172, 200]),
  pitch: see(-8, 40, [6, -150, 0], 225, 138, [180, 180]),
  circuit: see(-24, 56, [0, -47, 6], 400, 256, [212, 268]),
  above: see(180, 80, [0, -64, 0], 440, 304, [252, 340], { lens: 8 }),
  corner: see(180, 82, [-190, -225, 0], 840, 540, [560, 620], { lens: 6 }),
  study: see(-28, 40, [0, -85, 0], 330, 215, [230, 250]),
  built: see(-34, 34, [0, -52.7, 30], 340, 235, [262, 300]),
  whole: see(-90, 78, [66, 351, 0], 2080, 1330, [1700, 1850], { lens: 6 }),
});

const RESULT = {
  id: 'result', eyebrow: 'Result', title: text('Best recorded lap: 18 s', `${PAGE}summary[1][1]`), line: text('The best recorded lap was 18 s on the course, short of the under-15-second target.', 'projectData.lineFollower.summary'),
  leader: null, duration: 5, travel: [0.2, 1.2], caption: [0.8, 4.5], hold: 2.6,
  camera: { early: true, ...JOIN.rolled, path: [{ t: 2.4, ...JOIN.rolled }, { t: 5, ...JOIN.rolled, ...view(-34, 28) }] },
  pose: [], lines: [], channels: run(5, { floor: [[0, 0], [0.4, 0], [1.2, 1], [4.3, 1], [4.9, 0]], slide: [[0, 0], [0.6, 0], [4.8, 620]], spin: [[0, 0], [0.6, 0], [4.8, TURN(620)]] }),
};
const GENERATION = {
  id: 'first', eyebrow: 'First car', title: text('Two robot generations in two weeks', `${PAGE}description`), line: text('We built two generations in two weeks, and the second is much lighter.', 'caseStudySupplements.lineFollower.sections[6].items[2].value'),
  leader: null, duration: 5.6, travel: [0, CUT], caption: [0.8, 5.2], hold: 3.4,
  camera: { ...JOIN.weighed, path: [{ t: CUT, ...JOIN.rolled, ...view(-34, 28) }, { t: 1.5, ...JOIN.weighed, ...view(-22, 31) }, { t: 5.6, ...JOIN.weighed }] },
  pose: [], lines: [], clear: [grain(CAR.filter((name) => !SHARED.includes(name)), [0, 0.5]), grain(SHARED, [0, 0.5], [0.9, 1.4]), grain(of('first'), null, [0.9, 1.4]), grain(of('scale'), null, [0.5, 1.0])],
  channels: run(5.6, { first: at(0.6, 0, 1), wing: at(0.6, 1, 0), scale: at(0.3, 0, 1), up: [[0, 0], [0.6, 0], [0.601, 70], [1.1, 70], [2.1, SCALE]], reading: [[0, 0], [2.05, 0], [2.6, 428]] }),
  overlays: [line(['weights'], [2.6, 3.1], [5.2, 5.6])],
};
const SECOND = {
  id: 'second', eyebrow: 'Second car', title: text('33.6% lighter before the tail wing', `${PAGE}summary[1][1]`), line: text('Battery and chassis changes reduced total mass from 428 g to 284 g before the tail wing, a documented 33.6% reduction.', 'caseStudySupplements.lineFollower.sections[6].items[2].value'),
  phoneLine: text('Battery and chassis changes reduced total mass from 428 g to 284 g before the tail wing', 'caseStudySupplements.lineFollower.sections[6].items[2].value'),
  leader: null, duration: 7, travel: [0, CUT], caption: [0.8, 6.5], hold: 4.6,
  camera: { ...JOIN.weighed, path: [{ t: CUT, ...JOIN.weighed }, { t: 7, ...JOIN.weighed, ...view(-24, 32) }] },
  pose: [], lines: [], clear: [grain(of('first'), [0.4, 0.9]), grain(SHARED, [0.4, 0.9], [1.2, 1.7]), grain(LIGHT.filter((name) => !SHARED.includes(name)), null, [1.2, 1.7])],
  channels: run(7, { first: at(1.0, 1, 0), up: [[0, SCALE], [0.2, SCALE], [0.9, 60], [1.0, 60], [1.001, 70], [1.4, 70], [2.4, SCALE]], reading: [[0, 428], [0.2, 428], [0.45, 0], [2.35, 0], [2.9, 284]] }),
  overlays: [line(['weights'], [0.02, 0.4], [6.4, 6.8])],
};
const SLIP = {
  id: 'slip', eyebrow: 'Problem', title: text('Rear-wheel grip', `${MORE}[2].items[3].label`), line: text('The second car was so light that its rear wheels lost grip.', `${MORE}[2].items[3].value`),
  leader: null, duration: 5.2, travel: [0, CUT], caption: [0.8, 4.8], hold: 3.4,
  camera: { ...JOIN.rear, path: [{ t: CUT, ...JOIN.weighed, ...view(-24, 32) }, { t: 1.7, ...JOIN.rear, ...view(-140, 23) }, { t: 5.2, ...JOIN.rear }] },
  pose: [], lines: [], clear: [grain(of('scale'), [0, 0.5])],
  // (the wheels race, the floor hardly goes by; how much they slipped was never measured)
  channels: run(5.2, { scale: at(0.55, 1, 0), reading: at(0.55, 284, 0), up: [[0, SCALE], [0.4, SCALE], [1.1, 0]], floor: [[0, 0], [0.7, 0], [1.4, 1]], spin: [[0, 0], [1.8, 0], [2.2, 90, 'start'], [4.7, 1300, 'steady'], [5.0, 1370, 'stop']], slide: [[0, 0], [1.9, 0], [5.0, 46, 'steady']] }),
  overlays: [line(['slip'], [1.8, 2.2], [4.7, 5.0])],
};
const BALLAST = {
  id: 'ballast', eyebrow: 'Fix', title: text('Tail ballast', `${MORE}[2].items[4].label`), line: text('A tail wing of about 35 g, printed in PETG at 100% infill. It is ballast for the rear wheels and has no aerodynamic effect.', `${MORE}[2].items[4].value`),
  phoneLine: text('It is ballast for the rear wheels and has no aerodynamic effect.', `${MORE}[2].items[4].value`),
  leader: null, duration: 7.4, travel: [0, CUT], caption: [0.6, 6.9], hold: 4.2,
  camera: { ...JOIN.geared, path: [{ t: CUT, ...JOIN.rear }, { t: 1.6, ...JOIN.geared }, { t: 7.4, ...JOIN.geared, ...view(-146, 28) }] },
  pose: [], lines: [], clear: [grain(WING, null, [0.4, 0.8])],
  channels: run(7.4, { wing: at(0.2, 0, 1), wingUp: [[0, 60], [0.6, 60], [2.0, 0]], spin: [[0, 1370], [2.9, 1370], [6.9, 1370 + 640]], slide: [[0, 46], [2.9, 46], [6.9, 46 + 640]] }),
  overlays: [line(['mass'], [1.9, 2.3], [6.7, 7.1]), line(['grip'], [2.8, 3.2], [6.7, 7.1])],
};
const SENSING = {
  id: 'sensing', eyebrow: 'Sensing', title: text('14 reflectance channels', `${MORE}[1].items[0].value`), line: text('White tape read 80 to 270 on the 0 to 1023 scale; the grey and black floor read about 700 to 900.', 'caseStudySupplements.lineFollower.sections[6].items[3].value'),
  leader: null, duration: 6.8, travel: [0, CUT], caption: [0.8, 6.3], hold: 5.2,
  camera: { ...JOIN.sensing, path: [{ t: CUT, ...JOIN.geared, ...view(-146, 28) }, { t: 2.0, ...JOIN.sensing, ...view(-20, 32) }, { t: 6.8, ...JOIN.sensing }] },
  pose: [], lines: [], clear: [grain(CAR.filter((name) => !ARRAYS.includes(name)), [0.6, 1.3])],
  channels: run(6.8, { bare: at(1.4, 0, 1), shift: [[0, 0], [1.6, 0], [2.4, -64], [5.6, 64]] }),
  overlays: [line(['lamps', 'gauge'], [1.8, 2.3], [6.2, 6.6])],
};
const PITCH = {
  id: 'pitch', eyebrow: 'Iteration', title: text('8 mm sensor spacing replaced 4 mm', 'caseStudySupplements.lineFollower.sections[6].items[3].value'), line: text('4 mm sensor spacing was tested first; 8 mm spacing was then selected to increase the usable line-detection range in sharp turns.', `${MORE}[1].items[2].value`),
  phoneLine: text('8 mm spacing was then selected to increase the usable line-detection range in sharp turns.', `${MORE}[1].items[2].value`),
  leader: null, duration: 7.4, travel: [0, CUT], caption: [0.6, 6.9], hold: 6.0,
  camera: { ...JOIN.pitch, path: [{ t: CUT, ...JOIN.sensing }, { t: 1.2, ...JOIN.pitch }, { t: 7.4, ...JOIN.pitch, ...view(-4, 42) }] },
  pose: [], lines: [], clear: [grain(ARRAYS, [0, 0.4], [3.7, 4.1]), grain(of('array4'), [3.2, 3.6], [0.5, 0.9])],
  // (the same turning tape under both: past the narrow boards' last sensor, still under the wide ones')
  channels: run(7.4, { narrow: [[0, 0], [0.45, 0], [0.451, 1], [3.65, 1], [3.651, 0]], shift: [[0, 64], [0.45, 24], [1.2, 24], [2.6, 58], [3.3, 58], [3.7, 24], [4.4, 24], [5.8, 58], [7.4, 58]], turn: [[0, 0], [1.2, 0], [2.6, -0.5], [3.3, -0.5], [3.7, 0], [4.4, 0], [5.8, -0.5]] }),
  overlays: [line(['lamps', 'pitch'], [0.9, 1.2], [3.1, 3.3]), line(['lamps', 'pitch'], [4.0, 4.3], [6.9, 7.2])],
};
// The circuit on the car itself, two beats with one camera: what is powered from where, then the signal's way. Channel circuit is their clock (s):
// 0 to 4 the power, from 10 the signals; the live module draws the paths of the rig's CIRCUIT along the wires.
const POWERED = of('battery', 'battery_leads', 'switch', 'plug', 'controller', 'driver_left', 'driver_right'), SIGNALLED = of('array_left', 'array_right', 'signals_left', 'signals_right', 'controller', 'driver_left', 'driver_right', 'motor_left', 'motor_right', 'wheel_left', 'wheel_right');
const pale = (kept) => [{ names: CAR.filter((name) => !kept.includes(name)) }], ROLLS = 41; // mm the car goes on while the signal corrects it
const POWER = {
  id: 'power', eyebrow: 'Circuit', title: text('Circuit design', `${MORE}[5].title`), line: text('A toggle switch at the front cuts the 11.4 V supply to the motor drivers and Arduino Mega; its 5 V output feeds the sensors and driver logic.', `${MORE}[5].items[1].value`),
  phoneLine: text('A toggle switch at the front cuts the 11.4 V supply to the motor drivers and Arduino Mega', `${MORE}[5].items[1].value`),
  leader: null, duration: 5.9, travel: [0, CUT], caption: [0.3, 5.8], hold: 3.6,
  camera: { ...JOIN.circuit, path: [{ t: CUT, ...JOIN.pitch, ...view(-4, 42) }, { t: 1.2, ...see(-46, 36, [-6, -74, 12], 330, 212, [212, 262]) }, { t: 2.6, ...see(-44, 37, [-6, -74, 12], 330, 212, [212, 262]) }, { t: 3.9, ...JOIN.circuit, ...view(-28, 54) }, { t: 5.9, ...JOIN.circuit, ...view(-22, 57) }] },
  pose: [], lines: pale(POWERED), fade: [1.0, 1.4], clear: [grain(CAR.filter((name) => !ARRAYS.includes(name)), null, [0.4, 1.0])],
  channels: run(5.9, { bare: at(0.35, 1, 0), floor: [[0, 1], [0.35, 0]], shift: at(0.4, now.shift, 0), turn: at(0.4, now.turn, 0), slide: at(0.4, now.slide, now.slide - ROLLS), spin: at(0.36, now.spin, now.spin - ROLLS), circuit: [[0, 0], [1.3, 0], [5.6, 4.3, 'steady']],
    lever: [[0, 0], [0.36, 0], [0.361, 1], [2.3, 1], [2.42, 0]] }),
  overlays: [line(['power'], [1.2, 1.5], [5.6, 5.85])],
};
const SIGNAL = {
  id: 'signal', eyebrow: 'Circuit', title: text('Signal path', `${MORE}[5].items[2].label`), line: text('Fourteen sensor channels feed analog inputs A0 to A13; pins 9 to 12 send each motor driver a pair of PWM commands, and each driver powers one motor.', `${MORE}[5].items[2].value`),
  phoneLine: text('Fourteen sensor channels feed analog inputs A0 to A13; pins 9 to 12 send each motor driver a pair of PWM commands', `${MORE}[5].items[2].value`),
  leader: null, duration: 7.3, travel: [0, CUT], caption: [0.4, 7.0], hold: 2.9,
  camera: { ...JOIN.circuit, path: [{ t: CUT, ...JOIN.circuit, ...view(-22, 57) }, { t: 7.3, ...JOIN.circuit, ...view(-16, 60) }] },
  pose: [], lines: pale(SIGNALLED), fade: [0, 0.4],
  channels: run(7.3, { floor: [[0, 0], [0.1, 0], [0.7, 1]], circuit: [[0, 10], [0.4, 10], [7.0, 16.6, 'steady']], shift: [[0, 0], [3.0, 0], [3.5, 43.5], [5.9, 43.5], [6.9, 24]],
    slide: [[0, now.slide], [5.8, now.slide], [6.9, now.slide + ROLLS]], spin: [[0, now.spin], [5.8, now.spin], [6.9, now.spin + ROLLS]], lead: [[0, 0], [5.8, 0], [6.9, 26]] }),
  overlays: [line(['lamps', 'signal'], [0.3, 0.6], [7.0, 7.25])],
};
const STEERING = {
  id: 'steering', eyebrow: 'Steering', title: text('Off-center feedback', 'caseStudyData.lineFollower.engineering.checks[3][2]'), line: text('With the tape in the gap between the arrays, no sensor sees it and both wheels run at base speed; the further it moves to one side, the more the wheel speeds differ.', 'caseStudySupplements.lineFollower.sections[6].items[3].value'),
  phoneLine: text('With the tape in the gap between the arrays, no sensor sees it and both wheels run at base speed', 'caseStudySupplements.lineFollower.sections[6].items[3].value'),
  evidence: text('Logged test run', `${MORE}[4].items[2].label`),
  leader: null, duration: 10.4, travel: [0, CUT], caption: [0.9, 9.9], hold: 8.2,
  camera: { ...JOIN.above, path: [{ t: CUT, ...JOIN.circuit, ...view(-16, 60) }, { t: 0.9, ...see(-60, 66, [0, -80, 0], 420, 270, [252, 320]) }, { t: 1.9, ...JOIN.above, stop: true }, { t: 10.4, ...JOIN.above }] },
  pose: [], lines: [], fade: [0, 0.5],
  channels: run(10.4, { shift: [[0, now.shift], [1.4, 0]], lead: at(1.9, now.lead, 0), log: [[0, -1], [1.9, -1], [1.901, 0], [10.0, LOG_LONG, 'steady']] }),
  overlays: [line(['lamps', 'error', 'wheels'], [1.95, 2.4], [9.9, 10.3])],
};
const CORNER = {
  id: 'corner', eyebrow: 'Sharp corner', title: text('Sharp-turn detection', `${MORE}[4].items[1].label`), line: text('At a sharp turn the car turns in three fixed steps: until the outer sensor loses the tape, until it sees it again, then until an inner sensor finds it.', 'caseStudySupplements.lineFollower.sections[6].items[3].value'),
  phoneLine: text('At a sharp turn the car turns in three fixed steps', 'caseStudySupplements.lineFollower.sections[6].items[3].value'),
  leader: null, duration: 8.4, travel: [0, CUT], caption: [0.6, 7.9], hold: 6.6,
  camera: { ...JOIN.corner, path: [{ t: CUT, ...JOIN.above }, { t: 1.6, ...JOIN.corner, stop: true }, { t: 8.4, ...JOIN.corner }] },
  pose: [], lines: [],
  channels: run(8.4, { log: at(0.02, LOG_LONG, -1), shift: [[0, now.shift - 9], [0.6, 0]], floor: [[0, 1], [0.2, 1]], wide: [[0, 0], [1.5, 0.5]], course: [[0, 0], [0.2, 0], [1.6, 0.3]],
    corner: [[0, 0], [1.6, 0], [2.4, 0.6, 'start'], [3.0, 0.78, 'steady'], [4.0, 0.86, 'steady'], [5.4, 1.36, 'steady'], [6.4, 1.63, 'steady'], [7.8, CORNER_LONG, 'stop']] }),
  overlays: [line(['lamps', 'wheels', 'steps'], [1.6, 2.1], [7.7, 8.1])],
};
export const FEA = Object.freeze({
  provenanceUrl: 'assets/model-tour/line-follower-fea-20261227/provenance.json',
  field: Object.freeze({ url: 'assets/model-tour/line-follower-fea-20261227/side-load-field.bin.gz', part: 'chassis', fields: ['displacement'], axial: Object.freeze({ from: [0, 6 * U, 0], to: [0, -169.5 * U, 0], axis: [0, -1, 0] }), lift: 0.15 * U }),
  legend: Object.freeze({ displacementMax: 1.29 }), strings: Object.freeze({ legend: 'Displacement (mm)', legendMin: '0', legendMax: '1.29', fixture: 'Fixed' }),
  loads: Object.freeze([10, 28, 46, 62].map((x) => Object.freeze({ part: 'chassis', at: homeAt(x, -169.3 + (x - 0.6) * 0.202, -7.5), dir: [-0.198, 0.98, 0], onto: true }))),
  fixtures: Object.freeze([-42.5, 42.5].map((x) => Object.freeze({ part: 'chassis', at: homeAt(x, 0, 2.7), normal: [0, 0, 1] }))),
});
const fea = (key) => Object.freeze({ text: FEA.strings[key], source: `fea:${key}` });
const STUDY = {
  id: 'analysis', eyebrow: 'Analysis', title: text('Chassis FEA', `${MORE}[3].items[1].label`), line: text('The report gives 1.29 mm deformation under a 100 N load on one side of the chassis.', `${MORE}[3].items[1].value`),
  leader: null, duration: 6.8, travel: [0, CUT], caption: [0.7, 6.3], hold: 5.0,
  camera: { ...JOIN.study, legendBand: true, path: [{ t: CUT, ...JOIN.corner }, { t: 0.55, ...JOIN.corner }, { t: 0.56, ...JOIN.study, ...view(-34, 42), cut: true }, { t: 2.3, hold: 4.3, ...JOIN.study }, { t: 6.8, ...JOIN.study }] },
  pose: [], lines: [], clear: [grain(CAR.filter((name) => name !== 'chassis'), [0, 0.45]), grain(['chassis'], [0, 0.45], [0.65, 1.1])],
  channels: run(6.8, { corner: at(0.5, CORNER_LONG, 0), course: at(0.5, 0.3, 0), wide: at(0.5, 0.5, 0), floor: [[0, 1], [0.45, 0]], wing: at(0.5, 1, 0) }),
  field: { part: 'chassis', sweep: [2.2, 3.4], out: [6.1, 6.5] },
  overlays: [
    { kind: 'support', label: fea('fixture'), points: FEA.fixtures, draw: [1.3, 1.8], out: [6.1, 6.5] },
    { kind: 'loads', label: text('100 N load on one side', `${MORE}[3].items[1].value`), points: FEA.loads, draw: [1.6, 2.1], out: [6.1, 6.5], phoneBand: true },
    { kind: 'legend', label: fea('legend'), ticks: [fea('legendMin'), fea('legendMax')], draw: [2.4, 2.9], out: [6.1, 6.5] },
  ],
};
const FROM = 1.0, HELD = 34; // the build's clock starts at that second; the car is held so far over the page while it is put together
const comes = (unit, parts) => grain(parts, null, [BUILD[unit].at[0] + FROM, BUILD[unit].at[0] + FROM + 0.3]);
const WAITS = of('wheel_left', 'wheel_right', 'wing');
const ASSEMBLY = {
  id: 'assembly', eyebrow: 'Assembly', title: text('Printed materials', `${MORE}[3].items[0].label`), line: text('We 3D printed the chassis in PETG-HF, the wheels in TPU-85A and the tail wing in solid PETG.', `${MORE}[3].items[0].value`),
  leader: null, duration: 8.9, travel: [0, CUT], caption: [0.7, 8.4], hold: 1.4,
  camera: { ...JOIN.built, path: [{ t: CUT, ...JOIN.study }, { t: 1.1, ...see(-24, 37, [0, -40, 44], 420, 285, [292, 340]) }, { t: 5.6, ...see(-30, 36, [0, -42, 44], 420, 285, [292, 340]) }, { t: 7.3, ...JOIN.built }, { t: 8.9, ...JOIN.built, ...view(-46, 30) }] },
  pose: [], lines: [], clear: [grain(WAITS, null, [0.4, 0.9]), grain(NAMES.filter((name) => name.startsWith('tie_')), null, [WIRED[0] + FROM + 0.9, WIRED[0] + FROM + 1.2]), ...Object.keys(BUILD).filter((unit) => !BUILD[unit].waits).map((unit) => comes(unit, NAMES.filter((name) => unitOf(GROUP[name]) === unit)))],
  channels: run(8.9, { wing: at(0.3, 0, 1), wingUp: [[0, 0]], up: [[0, 0], [0.1, 0], [1.1, HELD], [7.4, HELD], [8.3, 0]], build: [[0, 0], [FROM, 0], [6.3 + FROM, 6.3, 'steady'], [6.3 + FROM + CUT, BUILT]], wires: [[0, 0], [WIRED[0] + FROM, 0], [WIRED[1] + FROM, 1]] }),
};
const START = 2.0, DONE = 7.8;
const LAPPED = {
  id: 'lap', eyebrow: 'On the course', title: text('18-second lap and remaining gap', `${PAGE}chapters[3].title`), line: text('The best recorded lap was 18 seconds, demonstrating an integrated robot while missing the under-15-second goal.', 'caseStudySupplements.lineFollower.sections[6].items[4].value'),
  leader: null, duration: 10.6, travel: [0, CUT], caption: [1.7, 9.0], hold: 5.8,
  camera: { ...JOIN.whole, path: [{ t: CUT, ...JOIN.built, ...view(-46, 30) }, { t: 2.0, ...JOIN.whole, stop: true }, { t: 8.0, ...JOIN.whole, stop: true }, { t: 9.5, ...JOIN.rolled }] },
  returnHome: [9.4, 10.5], pose: [], lines: [],
  channels: run(10.6, { floor: [[0, 0], [0.2, 0], [0.9, 1], [8.2, 1], [9.0, 0]], slide: [[0, 0]], wide: [[0, 0], [0.3, 0], [1.6, 1], [8.1, 1], [9.2, 0]], course: [[0, 0], [0.4, 0], [1.9, 1], [8.2, 1], [9.0, 0]], lap: [[0, 0], [START, 0], [DONE, LAP, 'steady'], [9.8, LAP], [9.801, 0]], spin: [[0, 0]] }),
  overlays: [line(['clock'], [1.5, 1.9], [8.6, 9.0])],
};

// The beats are written at an easy pace and shown a little quicker: every moment of a beat times one number.
function paced(beat, by) {
  const t = (v) => +(v * by).toFixed(4), window = (w) => (w ? w.map(t) : w), keys = (list) => list.map(([at, ...rest]) => [t(at), ...rest]);
  return { ...beat, duration: t(beat.duration), travel: window(beat.travel), caption: window(beat.caption), hold: t(beat.hold), ...(beat.returnHome ? { returnHome: window(beat.returnHome) } : {}),
    camera: { ...beat.camera, path: beat.camera.path.map((key) => ({ ...key, t: t(key.t), ...(key.hold ? { hold: t(key.hold) } : {}) })) }, channels: Object.fromEntries(Object.entries(beat.channels).map(([name, list]) => [name, keys(list)])),
    ...(beat.fade ? { fade: window(beat.fade) } : {}), ...(beat.clear ? { clear: beat.clear.map((own) => ({ ...own, out: window(own.out), ...(own.in ? { in: window(own.in) } : {}) })) } : {}), ...(beat.field ? { field: { ...beat.field, sweep: window(beat.field.sweep), out: window(beat.field.out) } } : {}),
    ...(beat.overlays ? { overlays: beat.overlays.map((own) => ({ ...own, draw: window(own.draw), out: window(own.out) })) } : {}) };
}
const DESIGN = [RESULT, GENERATION, SECOND, SLIP, BALLAST, SENSING, PITCH, POWER, SIGNAL, STEERING, CORNER, STUDY], FABRICATION = [ASSEMBLY, LAPPED];
export const TOUR = Object.freeze({
  key: 'lineFollower', id: 'lineFollower-20261227', subject: 'line-following robot', title: 'LineFollower Robot',
  sourceMotion: false, rig: RIG, toolkit: withLive(toolkit), parts: {},
  footprint: Object.freeze({ x0: 0.128, x1: 0.872, y0: 0.098, y1: 0.902 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: DESIGN.length }]),
  field: FEA.field, legendPicture: true, beats: Object.freeze([...DESIGN, ...FABRICATION].map((beat) => paced(beat, 0.94))),
});
export default TOUR;
