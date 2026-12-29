// The stage of each model tour: its light, the finish its metals take in that light, the shade in its gaps and holes, and the
// soft edge where something larger than the stage is cut off (2027-01-18). One entry a project, read by the engine when the tour
// is loaded, so a tour's own files need not know of it. A project without an entry is drawn exactly as before.
//
// Everything here comes in after the first picture (START) and is gone again before the last (END): the first and the last
// picture are the page's cover, drawn in the page's own light, and stay so to the pixel. How to make an entry, and the values
// that went wrong: notes in tools/tour-stage-20270118/README.md.
//
//   on          false: the entry is written down but not used
//   light       { surround: { low, high }, strips: [{ at, long, size, level }], level: { softbox, environment, key, fill, sky }, sweep: [from, to], rest }
//               surround and strips: as SOFTBOX in project-model-tour-render-20261221.js (at: where a strip hangs, [right, up, toward
//               the eye]; long: the way it runs; size: [half width, half length] in degrees; level: its brightness, the page's room is 1).
//               level: what the page's own lights and the strips are scaled to while the stage light is on.
//               sweep: the strips roll round the view between these two angles, one beat one way, the next back: a flat plate
//               facing one way has one colour, and shows that it is metal only when a light passes over it.
//               rest: beats (their ids) that keep the page's own light. A coloured analysis field does so by itself.
//               A tour that has a light of its own keeps it, and this is not read.
//   finishes    [{ of: [material names] or parts: [part names], metalness, roughness, tone, color, reflect }]: what they are in the stage
//               light; the model's own numbers come back as the light goes. tone scales the model's colour, color (linear rgb) replaces
//               it, reflect scales what it mirrors of the room.
//   occlusion   { strength, radius (the model's own units), gain, bias (both optional), shadow, beats: { id: 0 to 1 }, skip: [part names], covers: [part or group names: milky walls that hide the shade behind them] }: project-tour-occlusion-20270118.js.
//               shadow: how soft the edge of the parts' shadows on each other is (1: the page's own). beats: less of it, or none, in a beat
//               (a part drawn cut open, or tinted by a result).
//   edge        { top, bottom, phone, beats: { id: 'top bottom' } }: how many pixels of the stage's edge fade to the page's white, and in which
//               beats, on which sides (tools/tour-stage-20270118/edges.cjs finds them); phone: the share of those pixels on a phone. The
//               stage reaches the window's own left and right edges, where a cut is only the window's: left and right are for the rare rest.
export const STAGE_RELEASE = 'stage-20270118';
const START = [0.35, 1.5], END = [1.45, 0.15]; // (seconds after the tour's start, and before its end)
// (the owner, 2026-12-28: AURA and Javelin stay as they are)
const LEFT_ALONE = new Set(['aura', 'javelin']);

export const STAGES = Object.freeze({
  telecaster: { // (one millimetre is 0.0028)
    // Every flat plate looks up along one arc, from [0, .57, .82] to [0, 1, 0] (tools/tour-stage-20270118/mirror.cjs): nothing hangs there, so
    // the plates and the red keep their depth; the strips left, right and behind light the bevels, the knobs and the screws.
    light: {
      surround: { low: 0.15, high: 0.65 },
      strips: [
        { at: [-0.85, 0.3, 0.42], long: [0.1, 1, 0.1], size: [9, 55], level: 5 },
        { at: [0.85, 0.25, 0.45], long: [0, 1, 0.1], size: [6, 50], level: 4 },
        { at: [0, 0.5, -0.86], long: [1, 0, 0], size: [8, 60], level: 4 },
        { at: [0, -0.5, 0.85], long: [1, 0, 0], size: [4, 45], level: 2 },
      ],
      level: { softbox: 0.9, environment: 1.08, key: 0.9, fill: 0.8, sky: 0.8 },
      sweep: [-0.12, 0.16],
      // (the beats of bare walnut: a darker surround makes it darker than in the photographs)
      rest: ['joint', 'wiring', 'strips', 'predrill', 'glue', 'router', 'template', 'sanding', 'finish'],
    },
    // (assets/cover-telecaster.webp: bridge, control plate and pickup cover are mirror chrome, with sharp scratches and a sharp picture of the
    // phone in them; none of them is brushed)
    finishes: [
      { of: ['Chrome', 'Chrome, flat'], roughness: 0.06, metalness: 1 }, // (the flat faces of the plates mirror a room of their own: studio-finishes-guitar-20261229.js)
      { of: ['Chrome, knurled'], roughness: 0.22, metalness: 1 },
      { of: ['Bright screws'], roughness: 0.14, metalness: 1 },
      { of: ['Fret wire'], roughness: 0.16 },
      { of: ['Brass saddles', 'Strings'], roughness: 0.2 },
      { of: ['Red pearl pickguard'], tone: 1.15 }, // (the darker surround takes some of its red)
    ],
    // (none while the body is drawn cut open or a coat or a cut runs over it)
    occlusion: { strength: 0.5, radius: 0.04, shadow: 2.5, beats: { joint: 0, wiring: 0, strips: 0.6, router: 0, finish: 0 } },
    edge: { top: 80, bottom: 80, beats: { predrill: 'top bottom', router: 'top', template: 'bottom' } },
  },
  education: { // (the guitar's scale and parts; its plates look up and, from behind the bridge, back as well: [0, .8, -.6]. So the strip behind hangs lower)
    light: {
      surround: { low: 0.2, high: 0.75 },
      strips: [
        { at: [-0.85, 0.3, 0.42], long: [0.1, 1, 0.1], size: [9, 55], level: 5 },
        { at: [0.85, 0.25, 0.45], long: [0, 1, 0.1], size: [6, 50], level: 4 },
        { at: [0, 0.1, -0.99], long: [1, 0, 0], size: [5, 40], level: 3 },
        { at: [0, -0.5, 0.85], long: [1, 0, 0], size: [4, 45], level: 2 },
      ],
      level: { softbox: 0.9, environment: 1.08, key: 0.95, fill: 0.8, sky: 0.8 },
      sweep: [-0.12, 0.16],
    },
    finishes: [
      { of: ['Chrome', 'Chrome, flat'], roughness: 0.06, metalness: 1 },
      { of: ['Chrome, knurled'], roughness: 0.22, metalness: 1 },
      { of: ['Bright screws'], roughness: 0.14, metalness: 1 },
      { of: ['Fret wire'], roughness: 0.16 },
      { of: ['Brass saddles', 'Strings'], roughness: 0.2 },
    ],
    occlusion: { strength: 0.5, radius: 0.04, shadow: 2.5 },
  },
  ftc: { // (one millimetre is 0.0031)
    // The guitar's strips, but for the one behind. There ([0, .5, -.86]) the flat tops of the last beats looked straight into it and the red
    // tray went pink; lower and as long ([0, .12, -.99], 60 degrees) the red end panel did, seen along its face. It hangs between the two.
    // The one on the left hangs lower and further round: the front of the lift looks into the guitar's ([-.85, .3, .42]) in cascade and went white.
    light: {
      // Seen from above (rails) the mast and the slides mirror what lies below them; at the guitar's 0.2 they turned to gunmetal.
      surround: { low: 0.5, high: 1 },
      strips: [
        { at: [-0.97, -0.2, -0.1], long: [0, 1, 0], size: [9, 32], level: 5 },
        { at: [0.85, 0.25, 0.45], long: [0, 1, 0.1], size: [6, 50], level: 4 },
        { at: [0, 0.3, -0.95], long: [1, 0, 0], size: [5, 22], level: 3 },
        { at: [0, -0.5, 0.85], long: [1, 0, 0], size: [4, 45], level: 2 },
      ],
      level: { softbox: 0.9, environment: 1.2, key: 0.8, fill: 0.7, sky: 0.7 },
      sweep: [-0.12, 0.16],
    },
    finishes: [
      { of: ['FTC alloy', 'FTC slide'], roughness: 0.3, metalness: 0.97, tone: 0.86 },
      { of: ['FTC steel'], roughness: 0.33, metalness: 0.95 },
      { of: ['FTC brass'], roughness: 0.25, metalness: 0.95 },
      { of: ['FTC tape', 'FTC red'], reflect: 0.5 },
    ],
    occlusion: { strength: 0.75, radius: 0.08, gain: 3.5, bias: 0.14, shadow: 3 },
  },
  // Only the soft edge, in the beats where edges.cjs found 15% or more of the top or bottom edge covered, at 1440 or at 390 px of window (less,
  // and the fade takes a whole part that only touches the edge: at 6% it melted one of the FTC robot's wheels). Not in a beat with a coloured
  // result near the edge (steering's fatigue): white over it would change what its colours say. Only where a machine, its table, a floor or a
  // tool is cut: the thing itself never melts, its camera shows all of it or stops at the stage's edge (the dial and shaft close-ups). The testing machine from 8%: a column at the top.
  // The shade, at strengths and radii of about 20 mm looked at against the page without it. `covers`: milky walls, which hide the shade behind
  // them (the holes of the flange printed themselves on the pail).
  // steering (one millimetre is 0.006125): none over the coloured results; none at the cage's weld, where the torch, in the air in front of
  // the tube, left a loose streak on it.
  steering: { occlusion: { strength: 0.6, radius: 0.12, gain: 3.5, bias: 0.14, shadow: 2.5, beats: { fatigue: 0, fea: 0, 'made-weld-cage': 0 } }, edge: { top: 80, bottom: 80, beats: { 'made-lathe-shaft': 'bottom', 'made-mill-shaft': 'top bottom', 'made-lathe-cage': 'top bottom', 'made-weld-cage': 'bottom' } } },
  vineRobot: { occlusion: { strength: 0.6, radius: 0.13, gain: 3.5, bias: 0.14, shadow: 2.5, covers: ['vessel'], beats: { fea: 0 } }, edge: { top: 80, bottom: 80, beats: { waterjet: 'top bottom' } } },
  brakeSim: { occlusion: { strength: 0.6, radius: 0.15, gain: 3.5, bias: 0.14, shadow: 2.5, beats: { 'thermal-model': 0, 'thermal-result': 0, strength: 0, fatigue: 0 } }, edge: { top: 80, bottom: 80, beats: { waterjet: 'top bottom', grinding: 'top bottom' } } },
  jacket: { occlusion: { strength: 0.6, radius: 0.16, gain: 3.5, bias: 0.14, shadow: 2.5, covers: ['Jacket shell', 'Jacket sleeve, left', 'Jacket sleeve, right', 'Jacket hood'], beats: { 'heat-path': 0 } }, edge: { top: 80, bottom: 80, beats: { cover: 'top bottom', base: 'top bottom' } } },
  scanner: { // (one millimetre is 0.0056)
    // The supply's case and the box's foil look to both sides and a little down, their tops up and behind (from [0, .5, -.86] to [0, 1, -.14]): nothing
    // hangs there. The strip over the lens lies as lines along the rods.
    light: {
      surround: { low: 0.25, high: 0.85 },
      strips: [
        { at: [-0.85, 0.3, 0.42], long: [0.1, 1, 0.1], size: [8, 50], level: 4 },
        { at: [0.85, 0.35, 0.4], long: [0, 1, 0.1], size: [6, 50], level: 4 },
        { at: [0, 0.15, 0.98], long: [1, 0, 0], size: [4, 40], level: 3 },
      ],
      level: { softbox: 0.9, environment: 1.1, key: 1, fill: 0.8, sky: 0.8 },
      sweep: [-0.12, 0.16],
    },
    // (assets/scanner-live-7.webp: rods polished, the case galvanised, the foil smoothed by hand: bright, but not a mirror)
    finishes: [
      { of: ['Polished rod', 'Polished rod, upright'], roughness: 0.1, metalness: 1 },
      { of: ['Galvanised steel case'], roughness: 0.34 },
      { of: ['Copper foil'], roughness: 0.38, metalness: 0.92 },
      { of: ['Copper foil, faces that look up'], roughness: 0.42, metalness: 0.92 },
    ],
    occlusion: { strength: 0.7, radius: 0.14, gain: 3.5, bias: 0.14, shadow: 2.5 },
    edge: { top: 80, bottom: 80, beats: { box: 'top' } },
  },
  javelin: { edge: { bottom: 80, beats: { prototype: 'bottom', sunroof: 'bottom', stabilizers: 'bottom' } } },
  materialTest: { // (one millimetre is 0.002)
    // The grips' faces and round sides look level to the left and right, a little behind on the left ([-.95, -.1, -.3] and [.95, .1, .3]). The strip above on
    // the right runs away from the eye: it grades their round sides from light above to dark below, as the lab's ceiling does.
    light: {
      surround: { low: 0.28, high: 0.95 },
      strips: [
        { at: [-0.6, 0.35, 0.72], long: [0.1, 1, 0.1], size: [8, 55], level: 5 },
        { at: [0.45, 0.4, 0.8], long: [0, 1, 0.1], size: [5, 50], level: 4 },
        { at: [0.72, 0.68, 0.1], long: [0.2, 0, 1], size: [9, 45], level: 3.5 },
        { at: [-0.75, 0.5, -0.45], long: [0.5, 0, -0.8], size: [6, 40], level: 2.5 },
      ],
      level: { softbox: 0.9, environment: 1.1, key: 1, fill: 0.8, sky: 0.8 },
      sweep: [-0.14, 0.16],
    },
    // (assets/material-specimen-md.webp and material-bending-fixture.webp: nickel satin and neutral, jaws and rule light, the fixture's bar and blocks
    // much darker than they are)
    finishes: [
      { of: ['Satin nickel'], roughness: 0.3, metalness: 0.95 },
      { of: ['Satin nickel, turned edge'], roughness: 0.24, metalness: 0.95 },
      { of: ['Turned steel'], roughness: 0.24, metalness: 0.95 },
      { of: ['Hardened steel'], roughness: 0.26, metalness: 0.95, color: [0.56, 0.55, 0.53] },
      { of: ['Ground tool steel'], roughness: 0.32, metalness: 0.92, tone: 0.72 },
      { of: ['Ground support block'], roughness: 0.34, metalness: 0.92, tone: 0.75 },
      { of: ['Bare aluminum'], roughness: 0.3, metalness: 0.95 },
      { of: ['Bright rail'], roughness: 0.12, metalness: 1 },
      { of: ['Spring wire'], roughness: 0.22, metalness: 0.95 },
      { of: ['Black chrome case'], roughness: 0.16, metalness: 0.8 },
    ],
    occlusion: { strength: 0.7, radius: 0.045, gain: 3.5, bias: 0.14, shadow: 2.5 },
    edge: { top: 80, bottom: 80, beats: { result: 'top bottom', gauge: 'top bottom', md: 'top', three: 'top', film: 'top', setup: 'top bottom', stiffness: 'top', failure: 'top', inputs: 'top bottom' } },
  },
  // (the owner keeps the shell as it is: only the gaps between the layers apart in the first beat. The mold's seams went ragged)
  carbonSeat: { occlusion: { strength: 0.55, radius: 0.1, gain: 3.5, bias: 0.14, shadow: 1, beats: { goal: 0, plies: 0, mold: 0, cloth: 0, resin: 0, layup: 0, bag: 0, demold: 0, trim: 0, status: 0 } } },
  seat: { // (one millimetre is 0.0039)
    // The robot's strips. The bare sheet, the pads and the belts draw their own light (studio-finishes-seat-20261224.js); this one is for the frame's tubes and
    // steel, the slides, and the machines that cut and bend the sheet. Shade: none of it shows on the flat sheet, only in its corners, under the pads and behind the belts.
    light: {
      surround: { low: 0.3, high: 0.9 },
      strips: [
        { at: [-0.85, 0.3, 0.42], long: [0.1, 1, 0.1], size: [9, 55], level: 5 },
        { at: [0.85, 0.25, 0.45], long: [0, 1, 0.1], size: [6, 50], level: 4 },
        { at: [0, 0.3, -0.95], long: [1, 0, 0], size: [5, 22], level: 3 },
        { at: [0, -0.5, 0.85], long: [1, 0, 0], size: [4, 45], level: 2 },
      ],
      level: { softbox: 0.9, environment: 1.1, key: 1, fill: 0.8, sky: 0.8 },
      sweep: [-0.12, 0.16],
      rest: ['analysis', 'cornering'],
    },
    finishes: [
      { of: ['Zinc-plated steel'], roughness: 0.3, metalness: 0.95 },
      { of: ['Bolt, yellow zinc'], roughness: 0.26, metalness: 0.95 },
      { of: ['Frame, cut tube end'], roughness: 0.34, metalness: 0.95 },
      { of: ['Washer, worn zinc'], roughness: 0.4, metalness: 0.95 },
      { of: ['Adjuster, black steel'], roughness: 0.32 },
    ],
    occlusion: { strength: 0.6, radius: 0.1, gain: 3.5, bias: 0.14, shadow: 2.5 },
    edge: { top: 80, beats: { belts: 'top' } },
  },
  lineFollower: { // (one millimetre is 0.0146)
    // Board, scale and chassis look up behind the car, and seen from above straight at the eye; the pack and the hubs to either side below. Two strips beside
    // that, high left and high right, light the foil, the hubs, the can and the rims of the black prints.
    light: {
      surround: { low: 0.12, high: 0.62 },
      strips: [
        { at: [-0.85, 0.4, 0.35], long: [0.1, 1, 0.1], size: [8, 45], level: 4 },
        { at: [0.85, 0.35, 0.4], long: [0, 1, 0.1], size: [6, 42], level: 3.5 },
      ],
      level: { softbox: 0.9, environment: 1.05, key: 1, fill: 0.8, sky: 0.75 },
      sweep: [-0.12, 0.16],
      rest: ['analysis'],
    },
    finishes: [
      { of: ['Brass gears'], roughness: 0.22, metalness: 1 },
      { of: ['Solder and pins'], roughness: 0.25, metalness: 1 },
    ],
    occlusion: { strength: 0.65, radius: 0.12, gain: 3.5, bias: 0.14, shadow: 2.5, beats: { analysis: 0, power: 0, signal: 0 }, skip: [] },
    edge: { top: 80, bottom: 80, beats: { result: 'bottom', ballast: 'bottom', sensing: 'top bottom', pitch: 'top bottom', signal: 'top bottom', steering: 'top bottom', corner: 'bottom', lap: 'top bottom' } },
  },
  pool: { // (one millimetre is 0.006)
    // Seen from the clear side and a little above: floor and cover look up behind the launcher, the side plate down to the right, the front plates to the
    // left behind it. So nothing hangs behind or low in front; two strips beside it draw one line along the cue, the spacers, the shafts and the motor.
    light: {
      surround: { low: 0.12, high: 0.6 },
      strips: [
        { at: [-0.85, 0.35, 0.4], long: [0.1, 1, 0.1], size: [8, 50], level: 4 },
        { at: [0.6, 0.75, 0.3], long: [1, -0.6, 0], size: [6, 45], level: 3.5 },
      ],
      level: { softbox: 0.9, environment: 1.05, key: 1, fill: 0.8, sky: 0.75 },
      sweep: [-0.12, 0.16],
    },
    finishes: [
      { of: ['Bright steel'], roughness: 0.22, metalness: 1 },
      { of: ['Motor can'], roughness: 0.28, metalness: 0.95 },
      { of: ['Roller chain'], roughness: 0.32, metalness: 0.95 },
      { of: ['Milled aluminum cue base'], roughness: 0.34, metalness: 0.95 },
    ],
    occlusion: { strength: 0.65, radius: 0.15, gain: 3.5, bias: 0.14, shadow: 2.5, skip: ['cloth'] },
    edge: { top: 80, bottom: 80, beats: { laser: 'bottom', plasma: 'bottom', waterjet: 'top bottom', base: 'top bottom' } },
  },
});

// ---- reading it ----
const BASE = { softbox: 0, sheen: 0, turn: 0, tilt: 0, roll: 0, room: 0, environment: 1, key: 1, fill: 1, sky: 1 };
const clamp01 = (value) => Math.max(0, Math.min(1, value)), ease = (u) => { u = clamp01(u); return u * u * u * (u * (u * 6 - 15) + 10); };
const lengths = (beats) => { let start = 0; return beats.map((beat) => { const own = { id: beat.id, start, end: start + beat.duration }; start = own.end; return own; }); };
const RAMP = 0.5; // (seconds a beat's own share takes to come, inside the beat, and to go)

// How much of a thing there is at t: 0 at both ends of the tour, 1 between, times each beat's own share.
export function presence(beats, shares = null) {
  const spans = lengths(beats), last = spans.at(-1).end;
  const share = (span) => shares?.[span?.id] ?? 1;
  return (t) => {
    if (!(t > 0) || t >= last) return 0;
    const i = Math.max(0, spans.findIndex((span) => t < span.end)), span = spans[i], own = share(span), before = i ? share(spans[i - 1]) : own, after = i < spans.length - 1 ? share(spans[i + 1]) : own;
    // (a beat with less than the ones beside it is at its own share for all of its length: they come down to it before it starts)
    let value = own;
    if (after < own) value = own + (after - own) * ease((t - span.end + RAMP) / RAMP);
    if (before < own) value = Math.min(value, before + (own - before) * ease((t - span.start) / RAMP));
    return value * ease((t - START[0]) / (START[1] - START[0])) * (1 - ease((t - last + END[0]) / (END[0] - END[1])));
  };
}
// The light as the engine's own light track: keys on the first beat, whose seconds are the tour's.
function lightKeys(beats, { level = {}, sweep = null, rest = [] }) {
  const spans = lengths(beats), last = spans.at(-1).end, off = new Set(rest), on = [[START[0], 0], [START[1], 1]];
  spans.forEach((span, i) => {
    if (off.has(span.id) && !off.has(spans[i - 1]?.id) && i) on.push([span.start - RAMP, 1], [span.start, 0]);
    if (off.has(span.id) && !off.has(spans[i + 1]?.id) && i < spans.length - 1) on.push([span.end, 0], [span.end + RAMP, 1]);
  });
  on.push([last - END[0], 1], [last - END[1], 0]);
  const levels = { softbox: 0.9, ...level }, keys = {};
  for (const [name, value] of Object.entries(levels)) {
    if (!(name in BASE)) throw new Error(`Stage: no light called ${name}.`);
    keys[name] = on.map(([t, amount]) => [t, BASE[name] + (value - BASE[name]) * amount]);
  }
  if (sweep) keys.roll = [[0, sweep[0]], ...spans.map((span, i) => [span.end, sweep[i % 2 ? 0 : 1]])];
  return keys;
}
// What a page asks to leave out, for a look at the difference: ?stage=off, or no-light, no-occlusion, no-edge (more than one with commas).
const asked = () => (typeof location === 'object' && location ? new URLSearchParams(location.search).get('stage') || '' : '').split(',').filter(Boolean);
export function staged(tour, stages = STAGES, without = asked()) {
  const own = Object.prototype.hasOwnProperty.call(stages, tour.key) ? stages[tour.key] : null;
  if (!own || own.on === false || without.includes('off')) return tour;
  const lit = own.light && !tour.light && !tour.beats.some((beat) => beat.light) && !without.includes('no-light');
  const occlusion = own.occlusion && !LEFT_ALONE.has(tour.key) && !without.includes('no-occlusion') ? own.occlusion : null, edge = own.edge && !without.includes('no-edge') ? own.edge : null;
  if (!lit && !occlusion && !edge) return tour;
  const beats = lit ? tour.beats.map((beat, i) => (i ? beat : { ...beat, light: lightKeys(tour.beats, own.light) })) : tour.beats;
  return Object.freeze({ ...tour, beats, ...(lit ? { light: { surround: own.light.surround, strips: own.light.strips } } : {}),
    stage: Object.freeze({ finishes: lit ? own.finishes || null : null, full: lit ? own.light.level?.softbox ?? 0.9 : 0, occlusion, amount: occlusion ? presence(tour.beats, occlusion.beats) : null, edge }) });
}

// ---- the metals ----
// Each part's own numbers and those of the stage light, mixed by how much of that light is on. A part that shares its material with
// parts of another finish gets a copy of it (copy: the renderer's, which carries the material's own shader over).
export function createFinishes(list, copy) {
  const byPart = new Map(), byMaterial = new Map(), known = new WeakMap(), copies = new Map(), made = [];
  for (const finish of list) { for (const name of finish.parts || []) byPart.set(name, finish); for (const name of finish.of || []) byMaterial.set(name, finish); }
  const found = new Set();
  function dress(part) { // (once a part, before its programs are asked for)
    const own = part.object.material;
    if (known.has(part) || !own) return;
    const list = Array.isArray(own) ? own : [own], finishes = list.map((material) => byPart.get(part.name) || byMaterial.get(material.name) || null);
    known.set(part, finishes.some(Boolean) ? { finishes, own: list.map((material) => ({ roughness: material.roughness, metalness: material.metalness, color: material.color?.clone(), reflect: material.envMapIntensity ?? 1 })) } : null);
    finishes.filter(Boolean).forEach((finish) => found.add(finish));
    if (!byPart.has(part.name)) return;
    const next = list.map((material) => {
      const key = `${material.uuid}|${list.indexOf(material)}|${[...byPart.values()].indexOf(byPart.get(part.name))}`;
      if (!copies.has(key)) { const twin = copy(material); twin.name = material.name; copies.set(key, twin); made.push(twin); }
      return copies.get(key);
    });
    part.object.material = Array.isArray(own) ? next : next[0];
  }
  return {
    dress,
    apply(parts, mix) {
      for (const part of parts) {
        const kept = known.get(part);
        if (!kept) { if (kept === undefined) dress(part); continue; }
        const now = Array.isArray(part.object.material) ? part.object.material : [part.object.material];
        now.forEach((material, i) => {
          const finish = kept.finishes[i], own = kept.own[i];
          if (!finish || !material || material.userData.stageMix === mix) return;
          material.userData.stageMix = mix;
          for (const name of ['roughness', 'metalness']) if (finish[name] !== undefined) material[name] = own[name] + (finish[name] - own[name]) * mix;
          if (finish.color && material.color) material.color.setRGB(...['r', 'g', 'b'].map((c, k) => own.color[c] + (finish.color[k] - own.color[c]) * mix));
          else if (finish.tone !== undefined && material.color) material.color.copy(own.color).multiplyScalar(1 + (finish.tone - 1) * mix);
          if (finish.reflect !== undefined) material.envMapIntensity = own.reflect * (1 + (finish.reflect - 1) * mix);
        });
      }
    },
    missing: () => list.filter((finish) => !found.has(finish)),
    dispose() { for (const material of made) material.dispose(); },
  };
}

// ---- the soft edge ----
// Strips of the page's white over the picture, under the words and lines, there only in the beats that ask for them. They need nothing from
// the renderer, and the cover and the first and last picture have none. show(t): their strength at t (outside the tour: none).
const SIDES = { top: ['height', 'bottom', 'left:0;right:0'], bottom: ['height', 'top', 'left:0;right:0'], left: ['width', 'right', 'top:0;bottom:0'], right: ['width', 'left', 'top:0;bottom:0'] };
// (an ease rather than a straight ramp, whose two ends would show as lines)
const FALL = [[0, 1], [0.12, 0.96], [0.3, 0.78], [0.5, 0.47], [0.7, 0.19], [0.88, 0.04], [1, 0]].map(([at, a]) => `rgba(255,255,255,${a}) ${at * 100}%`).join(',');
export function edgeShares(edge, beats) {
  return Object.keys(SIDES).filter((side) => edge[side] > 0).map((side) => {
    const shares = edge.beats && Object.fromEntries(beats.map(({ id }) => [id, (edge.beats[id] || '').split(' ').includes(side) ? 1 : 0]));
    return { side, at: presence(beats, shares) };
  });
}
export function mountEdge(stage, edge, beats) {
  if (!stage || !edge || typeof document === 'undefined') return null;
  const layer = document.createElement('div'), share = edge.phone ?? 0.6;
  layer.className = 'tour-edge'; layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none;overflow:hidden';
  const strips = edgeShares(edge, beats).map(({ side, at }) => {
    const [along, to, across] = SIDES[side], node = document.createElement('div'), px = edge[side];
    // (all of it from about 1000 px of window, `share` of it on a 375 px one)
    node.style.cssText = `position:absolute;${side}:0;${across};${along}:clamp(${(px * share).toFixed(1)}px,calc(${(px * (share - (1 - share) * 0.6)).toFixed(1)}px + ${(px * (1 - share) * 0.16).toFixed(2)}vw),${px}px);background:linear-gradient(to ${to},${FALL});opacity:0`;
    layer.append(node);
    return { node, at, shown: 0 };
  });
  stage.append(layer);
  return { layer, show(t) { for (const strip of strips) { const value = Math.round(strip.at(t) * 250) / 250; if (value !== strip.shown) { strip.shown = value; strip.node.style.opacity = value; } } } };
}

// ---- slow frames ----
// The shade's own watch: while the tour plays, how long each drawn frame waits for the one before. When half of the last SAMPLES
// (or of the last second and a half) are late, the shade goes out over FADE seconds and stays out until the page is left. Nothing else changes with it.
export const LATE_MS = 27, SAMPLES = 24, FADE = 0.7;
export function createWatch({ late = LATE_MS, samples = SAMPLES, fade = FADE } = {}) {
  const gaps = [];
  let last = null, off = false, level = 1;
  return {
    get level() { return ease(level); }, get off() { return off; }, get fading() { return off && level > 0; },
    // now: milliseconds, or null where the clock stood still (a pause, a seek, a wait for a file)
    frame(now) {
      if (now === null || last === null) { last = now; return; }
      const gap = now - last; last = now;
      if (off) { level = Math.max(0, level - Math.min(gap, 50) / 1000 / fade); return; } // (at most a fourteenth a picture, however slow they are)
      if (gap > 1000) return; // (a hidden page, a debugger)
      gaps.push(gap); if (gaps.length > samples) gaps.shift();
      // (on a very slow device not all of the samples: a second and a half of them, eight at least)
      if ((gaps.length === samples || (gaps.length > 7 && gaps.reduce((sum, own) => sum + own, 0) > 1500)) && [...gaps].sort((a, b) => a - b)[gaps.length >> 1] > late) off = true;
    },
    stats() { const sorted = [...gaps].sort((a, b) => a - b); return { off, level, median: sorted.length ? sorted[sorted.length >> 1] : null, samples: gaps.length }; },
  };
}
