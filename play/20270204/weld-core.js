// The rules of TIG MASTER: practice pieces of steel, an open joint, and a hand that has to find out for itself how much current and how much speed each of them wants.
// The rules never say what is right: no window, no mark and no word leaves this file that names the current or the way to turn it. What there is to know lies in seen(): what the
// puddle looks like. No THREE, no DOM, no clock, no Math.random. It is a game: textbook values where there are any, the rest chosen for play; none of it is a setting, a size or a material
// of the project (tools/studio-play-20270119/weld.md says which is which).
//
// Lengths are mm, times s, temperatures °C, heat in J. `x` runs along the seam from 0 to SEAM; `y` runs across it, negative on piece A, positive on piece B, 0 on the joint, along the
// surface of either piece, whatever the angle in which the two are drawn.

export const STEP = 1 / 60;

// ---- the pieces ----
// thick: A, B in mm, as a drawing would write them. joint: how the picture sets them together. rod: false, or it is fed by hand. through: A goes on behind the joint, so its heat has two ways to go.
// wide: the bead such a piece wants, mm (about three times a thin sheet, a leg about as long as the thinner of two thick plates is thick); it is what the inspection measures by. within: how far from it, as a share, the bead may be. gap: the open joint.
const piece = (key, name, joint, thick, more) => Object.freeze({ key, name, joint, thick: Object.freeze(thick), rod: true, gap: 0.3, ...more, through: joint === 'tee' || joint === 'lap' || joint === 'tube', fillet: joint === 'tee' || joint === 'lap' || joint === 'tube' });
export const PIECES = Object.freeze([
  piece('corner', 'Outside corner', 'corner', [2, 2], { wide: 4.6, within: 0.28, gap: 0.2, rod: false }),
  piece('butt', 'Butt joint', 'butt', [3, 3], { wide: 5.6, within: 0.25, gap: 0.8 }),
  piece('lap', 'Lap joint', 'lap', [2, 2], { wide: 4.8, within: 0.23, gap: 0.2 }),
  piece('thick', 'Thick T-joint', 'tee', [6, 6], { wide: 7.4, within: 0.23, gap: 0.4 }),
  piece('tube', 'Tube on plate', 'tube', [4, 2], { wide: 5, within: 0.21, gap: 0.3 }),
  piece('uneven', 'Thin on thick', 'tee', [6, 1.5], { wide: 4.5, within: 0.22, gap: 0.3 }),
  piece('thin', 'Thin butt joint', 'butt', [1, 1], { wide: 3.4, within: 0.18, gap: 0.35 }),
]);
const BY = Object.freeze(Object.fromEntries(PIECES.map((p) => [p.key, p])));
export const pieceOf = (s) => BY[typeof s === 'string' ? s : s?.piece] ?? PIECES[0];
export const written = (p) => `${p.thick[1]} mm to ${p.thick[0]} mm`; // how thick they are, as on a drawing

export const SEAM = 72;            // chosen: about half a minute at a usual pace
export const MARGIN = 4;           // chosen: the pieces run on this far past both ends of the seam
export const TACK = 5;             // chosen: length of the tack that is already there at each end
export const STATION = 0.5;        // chosen: spacing of the bead's stations
export const STATIONS = SEAM / STATION;
export const DX = 1;               // chosen: the heat grid along the seam
export const NX = SEAM / DX + 2 * MARGIN / DX;
// Cells of one piece from the joint outwards: fine where the pool is, coarse where only the colours are.
export const CELLS = Object.freeze([1, 1, 1, 1, 1, 1, 1.3, 1.7, 2.2, 3, 4]);
export const NS = CELLS.length;
export const NY = 2 * NS;
export const HALF = CELLS.reduce((sum, d) => sum + d, 0);   // width of each piece that is worked out, 18.2 mm; beyond it lies the rest of the piece (REST)
const DY = [...[...CELLS].reverse(), ...CELLS];
export const PLATE_X = Object.freeze(Array.from({ length: NX }, (unused, i) => (i + 0.5) * DX - MARGIN));
export const PLATE_Y = Object.freeze(DY.map((d, j) => DY.slice(0, j).reduce((sum, v) => sum + v, 0) + d / 2 - HALF));
export const STATION_X = Object.freeze(Array.from({ length: STATIONS }, (unused, i) => (i + 0.5) * STATION));

// ---- steel, textbook round figures for plain steel, one value over the whole range ----
export const AMBIENT = 20;         // textbook: a room
export const K = 0.034;            // textbook: conductivity, W/mm K (about 50 cold, 27 hot; a hot average)
export const CV = 0.0054;          // textbook: heat held by a mm3 per K (0.69 J/g K x 7.85 mg/mm3)
export const T_SOLID = 1450;       // textbook: starts to melt
export const T_LIQUID = 1500;      // textbook: all melted
export const LATENT = 2.1;         // textbook: heat of melting, J/mm3 (270 J/g)
export const ALPHA = K / CV;       // 6.3 mm2/s
export const STIR = 0.8;           // chosen: liquid steel is stirred, so it carries this much more heat than still metal
const LOSS = 1.5e-5;               // textbook: air on a plate, W/mm2 K
const RADIATE = 0.7 * 5.67e-14;    // textbook: emissivity 0.7 x Stefan-Boltzmann, W/mm2 K4
const BOIL_FROM = 2400, BOIL = 0.05; // chosen: above this the pool's face loses heat fast (evaporation), which caps it
const H_SOLID = CV * (T_SOLID - AMBIENT), H_LIQUID = H_SOLID + CV * (T_LIQUID - T_SOLID) + LATENT;
const FACE = 1.5;                  // chosen, mm: the upper of the two layers is half the sheet, but in plate never deeper than this
const CAP = 0.15;                  // chosen: the largest share of the two layers' difference that they even out in a STEP (a thin sheet is through and through one heat within a twentieth of a second anyway)
export const ACROSS_MOST = 1.3;    // chosen: a plate that goes on behind the joint takes this much more heat at its narrowest place, and double beyond it (what it takes there, it takes on both sides)
// The rest of the piece, beyond the cells: it takes heat at this distance and warms up as a whole, a little, during a seam. So the current that is right stays the same from the first
// centimetre to the last but for a few per cent, as on a real piece: a bit less pedal, or a bit faster, at the end.
const REST = Object.freeze({ far: 9, warm: 0.016 }); // chosen: mm of steel between the last cell and it; °C a J for a mm of thickness
// Explicit conduction keeps its sign only while this is under 1 (tested): the largest share of its heat a cell can hand on in a STEP.
export const CONDUCT_LIMIT = STEP * ALPHA * (1 + STIR) * (3 + ACROSS_MOST) / (DX * DX) + CAP;

// ---- the machine and its arc ----
export const AMPS = Object.freeze([10, 300]); // chosen: a usual small machine. One range and one opening place for every piece, or the scale itself would be a hint
export const OPENING = 60;         // chosen: where the current stands when one comes to the bench
export const ampsOf = (v) => AMPS[0] * (AMPS[1] / AMPS[0]) ** clamp(v), placeOf = (amps) => Math.log(clamp(amps, ...AMPS) / AMPS[0]) / Math.log(AMPS[1] / AMPS[0]); // the dial's travel, 0 to 1: every tooth is the same share, so that thin sheet can be set as finely as plate
const VOLTS = Object.freeze([8.5, 0.8]); // textbook: an argon arc of 2 to 3 mm runs near 10 to 11 V, longer arcs a little more
const EFFICIENCY = 0.72;           // textbook: share of a TIG arc's power that goes into the work, 0.65 to 0.8
export const ARC_GAP = 2.4;        // textbook: the tungsten about its own diameter off the work; the automatic arc length
const SPOT = Object.freeze([0.85, 0.0045, 0.12]); // chosen: the arc's Gaussian radius, mm: at no current, wider a mm for each ampere, and as the arc is drawn out
const CURRENT_LAG = 0.08;          // chosen: how fast the machine follows the dial

// ---- the hand ----
export const REACH_Y = 6;          // chosen: how far the torch can leave the joint
const HAND_LAG = 0.07, HAND_LAG_Y = 0.13; // chosen: swallows a thumb's trembling, more of it across the seam
const HAND_SPEED = 45;             // chosen: the fastest the torch can be carried, mm/s
const LIFT_GRACE = 0.60;           // chosen: a finger may leave the glass this long (to take a new grip) before the arc goes out

// ---- rod ----
export const CROWN = 0.10;         // chosen: the crown a good bead has over the sheet, share of its width
export const PITCH = 0.36;         // chosen: from one dab to the next, share of the bead's width: about every second at a usual pace
const DAB_TIME = 0.1;              // chosen: a dab goes in over this time
const SOON = 0.22, SOON_SHARE = 0.3; // chosen: a tap this soon after the last one (a nervous double click) gives only this share of a dab
export const HOLD_AFTER = 0.28;    // chosen: a press longer than this feeds on, a shorter one is a dab
const HOLD_DABS = 1.7;             // chosen: dabs a second while it is held: more than any piece needs, so a rod held for good heaps the bead up
const HOLD_RIPPLE = 0.3;           // chosen: a rod that stays in makes fine ripples this often, s
const HEAT_IN = 0.6 * (CV * (T_LIQUID - AMBIENT) + LATENT); // J a mm3 of rod takes from the pool (chosen: the arc has warmed the rod's end for the other 0.4)
const COLD_POOL = 0.38;            // chosen: a pool narrower than this share of the piece's bead does not take the rod: it sticks
const ROD_WAIT = 0.3;              // chosen: a dab that is a little early waits this long for the pool, then sticks as a lump
const LUMP_LONG = 2.5;             // chosen: length of such a lump along the seam, mm

// ---- what makes a joint, and what spoils it ----
const SETS = Object.freeze([0.42, 0.14]); // chosen, s: metal stays wet this long after it is cold enough to set, and longer in thicker pieces (s a mm of the thinner one): so a pool that is carried along fast is drawn out to a tail, and one that stands is round
const TAIL = Object.freeze([26, 0.75, 2.2, 0.2, 2]); // after Rosenthal: how long a pool is goes with the heat laid on it and against the steel that carries it away, and not with the speed. So a weak arc has a short round pool and a strong one a long pool: amperes for a mm of steel, and to which power the mm (every way the heat can go) count; to which power the ratio counts; the least and the most of it
const WET = 0.7;                   // chosen: melted width at which a station counts as pool
export const DEEP = Object.freeze([0.5, 1.1]); // chosen: either piece has to be melted this share of its thickness down, or this many mm in plate, or the two are not one
const LIFTS = 0.9;                 // chosen, mm: the hand lifts by itself over a high coin, up to this much; over a real heap, or while the rod is held in, the tungsten still touches
const TOUCH = 0.5;                 // chosen: metal that stands this close to the tungsten, on the average, touches it when it swells
const DIP_OUT = 0.55, DIRTY = 3.5; // chosen: the arc is out this long after a touch, and restless this long
const LEVEL = 0.25, LEVEL_PASSES = 5; // chosen: the pool levels itself in about 0.2 s, so slow dabs show as steps and quick ones run together
const HANG = Object.freeze([0.62, 0.35, 0.55]); // chosen: a sheet whose root is melted wider than this share of the bead on its side hangs; this much more (mm for a mm of thickness, and mm) and it falls in one to three seconds
const HANG_FAST = 0.8;             // chosen: but never quicker than this share a second: one sees it sink for more than a second before it goes
const HOLE_THROUGH = 0.75;         // chosen: share of the arc lost through a hole
const SOFT = Object.freeze([0.3, 250]); // chosen: cold metal around the pool holds it up; warmed by this many °C it holds it up badly

// ---- the run ----
const TACK_WARM = 300;             // chosen: the tack at the start was made just now
const END_ZONE = 2.2, END_FILL = 1; // chosen: at the last tack the current runs down by itself over this time, and the run is over
const COOL_S = 1.2;                // chosen: then the last metal sets
export const MAX_S = 150; const IDLE_S = 20, READY_S = 600; // chosen: a piece ends anyway after this long; with the arc out this long; untouched this long

// Faults of a station, as bits.
export const FAULT = Object.freeze({ COLD: 1, SIDE: 2, BARE: 4, HOLE: 8, UNDERCUT: 16, WIDE: 32, TALL: 64, LUMP: 128, DIP: 256, SUNK: 512, SMALL: 1024, OFF: 2048 });
// What the metal beside a weld looks like, by the hottest it has been: linear multiples of the bare steel's colour. Straw, bronze, purple, blue
// and grey are the site's own drawing of them (OXIDE in project-model-tour-steering-20261221.js); bare, pale blue and the last grey are ours. The temperatures are the textbook's oven colours (straw 225, brown 265,
// purple 280, blue 300, pale blue 330, grey above 370), moved up for a few seconds of heat instead of minutes (weld.md); approximate.
// Spread wider over the heat than an oven would show them, so that they lie as soft broad bands beside the bead, as in the steering tour's weld, and not as a thin line round it: chosen for the look.
export const TINT = Object.freeze([[260, [1, 1, 1]], [380, [0.97, 0.91, 0.77]], [510, [0.93, 0.79, 0.55]], [620, [0.80, 0.62, 0.50]], [700, [0.61, 0.61, 0.62]], [800, [0.46, 0.68, 0.86]],
  [960, [0.68, 0.77, 0.89]], [1130, [0.82, 0.85, 0.88]], [1450, [0.85, 0.85, 0.86]]].map(([t, c]) => Object.freeze([t, Object.freeze(c)])));
// Light given off by hot steel (textbook: first dull red about 550, cherry 750, orange 950, yellow 1150, near white 1350): linear colour, brightness in it.
export const GLOW = Object.freeze([[520, [0, 0, 0]], [650, [0.06, 0.006, 0.001]], [800, [0.32, 0.035, 0.004]], [950, [0.85, 0.19, 0.02]], [1150, [1.5, 0.62, 0.12]],
  [1350, [2.1, 1.35, 0.55]], [1500, [2.4, 1.9, 1.15]], [2400, [3.2, 3, 2.6]]].map(([t, c]) => Object.freeze([t, Object.freeze(c)])));
function ramp(stops, t, out) {
  let i = 1;
  while (i < stops.length - 1 && t > stops[i][0]) i++;
  const [t0, a] = stops[i - 1], [t1, b] = stops[i], u = clamp((t - t0) / (t1 - t0));
  for (let c = 0; c < 3; c++) out[c] = a[c] + (b[c] - a[c]) * u;
  return out;
}
export const tintColour = (peak, out = [0, 0, 0]) => ramp(TINT, peak, out);
export const glowColour = (temperature, out = [0, 0, 0]) => ramp(GLOW, temperature, out);

const clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
const number = (v, otherwise) => (typeof v === 'number' && Number.isFinite(v) ? v : otherwise);
const zeros = (n, v = 0) => Array.from({ length: n }, () => v);
function random(state) { // mulberry32, its counter kept in the state
  state.rng = (state.rng + 0x6d2b79f5) >>> 0;
  let t = state.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---- heat: two layers of cells, held as heat over ambient in J/mm3, so that melting takes and gives back its heat ----
export function temperatureOf(h) {
  if (h <= H_SOLID) return AMBIENT + h / CV;
  if (h < H_LIQUID) return T_SOLID + (T_LIQUID - T_SOLID) * (h - H_SOLID) / (H_LIQUID - H_SOLID);
  return T_LIQUID + (h - H_LIQUID) / CV;
}
const meltedOf = (h) => (h <= H_SOLID ? 0 : h >= H_LIQUID ? 1 : (h - H_SOLID) / (H_LIQUID - H_SOLID));
// What the two layers of a piece are: face and root of either side, mm, and how many times over each cell stands for steel (2 where the plate goes on behind the joint).
const layers = (t) => { const face = Math.min(t / 2, FACE); return [face, t - face]; };
const GRIDS = new Map();
export function gridOf(p) {
  if (GRIDS.has(p.key)) return GRIDS.get(p.key);
  const face = [], root = [], many = [], across = [], down = [];
  for (let j = 0; j < NY; j++) {
    const side = j < NS ? 0 : 1, out = j < NS ? NS - 1 - j : j - NS, [a, b] = layers(p.thick[side]), two = side === 0 && p.through;
    face.push(a); root.push(b); many.push(two && out >= 2 ? 2 : 1); down.push(Math.min(STEP * K / ((a + b) / 2), CAP * CV / (1 + STIR) * Math.min(a, b)));
  }
  for (let j = 0; j + 1 < NY; j++) { // how much of a full face of steel two neighbours share, over the middle of their distance
    const wide = (DY[j] + DY[j + 1]) / 2, two = p.through && j + 1 < NS, out = NS - 2 - j; // (out: of the inner one)
    across.push(STEP * K / wide * (two ? (out >= 2 ? 2 : out === 1 ? ACROSS_MOST : 1) : 1));
  }
  const grid = Object.freeze({ face, root, many, across, down }); GRIDS.set(p.key, grid); return grid;
}
const T_TOP = new Float64Array(NX * NY), T_ROOT = new Float64Array(NX * NY), F_TOP = new Float64Array(NX * NY), F_ROOT = new Float64Array(NX * NY);
const FLOW = new Float64Array(NX * NY), FLOW_ROOT = new Float64Array(NX * NY);
// One STEP of conduction in both layers and between them, and of loss to the air. `bridge[i]` (0 to 1) is how well column i's two pieces are
// connected at the joint. `plain` (tests only): no melting, no stirring, no loss, so the result can be held against the textbook's solution.
export function conduct(top, root, bridge, p, plain = false) {
  const n = NX * NY, stir = plain ? 0 : STIR / 2, along = STEP * K / (DX * DX), g = gridOf(p);
  for (let c = 0; c < n; c++) {
    if (plain) { T_TOP[c] = top[c] / CV; T_ROOT[c] = root[c] / CV; F_TOP[c] = 0; F_ROOT[c] = 0; }
    else { T_TOP[c] = temperatureOf(top[c]); T_ROOT[c] = temperatureOf(root[c]); F_TOP[c] = meltedOf(top[c]); F_ROOT[c] = meltedOf(root[c]); }
  }
  for (let pass = 0; pass < 2; pass++) {
    const T = pass ? T_ROOT : T_TOP, F = pass ? F_ROOT : F_TOP, out = pass ? FLOW_ROOT : FLOW, deep = pass ? g.root : g.face, meet = Math.min(deep[NS - 1], deep[NS]);
    out.fill(0);
    for (let i = 0; i < NX; i++) {
      const row = i * NY;
      for (let j = 0; j < NY; j++) {
        const c = row + j;
        if (i + 1 < NX) { const d = c + NY, q = along * (1 + stir * (F[c] + F[d])) * (T[c] - T[d]); out[c] -= q; out[d] += q; }
        if (j + 1 < NY) {
          const q = g.across[j] * (1 + stir * (F[c] + F[c + 1])) * (T[c] - T[c + 1]);
          if (j === NS - 1) { const k = q * bridge[i] * meet; out[c] -= k / (DY[j] * deep[j]); out[c + 1] += k / (DY[j + 1] * deep[j + 1]); }
          else { out[c] -= q / (DY[j] * g.many[j]); out[c + 1] += q / (DY[j + 1] * g.many[j + 1]); }
        }
      }
    }
  }
  for (let c = 0; c < n; c++) {
    const j = c % NY, q = g.down[j] * (1 + stir * (F_TOP[c] + F_ROOT[c])) * (T_TOP[c] - T_ROOT[c]);
    let a = FLOW[c] - q / g.face[j], b = FLOW_ROOT[c] + q / g.root[j];
    if (!plain) { a -= airLoss(T_TOP[c]) / g.face[j]; b -= airLoss(T_ROOT[c]) / g.root[j]; }
    top[c] = plain ? top[c] + a : Math.max(0, top[c] + a);
    root[c] = plain ? root[c] + b : Math.max(0, root[c] + b);
  }
}
// The rest of either piece takes heat from the outermost cells, and warms up by it. rest: [A, B], °C over the room.
export function drain(top, root, rest, p) {
  const g = gridOf(p), k = STEP * K / REST.far;
  for (const side of [0, 1]) {
    const j = side ? NY - 1 : 0, many = g.many[j]; let took = 0;
    for (let i = 0; i < NX; i++) { const c = i * NY + j;
      const a = k * (top[c] / CV - rest[side]) / DY[j], b = k * (root[c] / CV - rest[side]) / DY[j]; top[c] = Math.max(0, top[c] - a); root[c] = Math.max(0, root[c] - b); took += (a * g.face[j] + b * g.root[j]) * DY[j] * DX * many; }
    // the two ends of the seam: there the piece goes on as well
    for (const i of [0, NX - 1]) for (let n = 0; n < NS; n++) { const at = side ? NS + n : NS - 1 - n, c = i * NY + at;
      const a = k * (top[c] / CV - rest[side]) / DX, b = k * (root[c] / CV - rest[side]) / DX; top[c] = Math.max(0, top[c] - a); root[c] = Math.max(0, root[c] - b); took += (a * g.face[at] + b * g.root[at]) * DY[at] * DX * g.many[at]; }
    rest[side] += took * REST.warm / p.thick[side] / many;
  }
}
const COLD4 = (AMBIENT + 273) ** 4;
function airLoss(t) {
  if (t < AMBIENT + 0.01) return 0;
  const k = t + 273, square = k * k;
  return STEP * (LOSS * (t - AMBIENT) + RADIATE * (square * square - COLD4) + (t > BOIL_FROM ? BOIL * (t - BOIL_FROM) : 0));
}
const WX = new Float64Array(NX), WY = new Float64Array(NY);
// Lays `joules` on the face under a Gaussian spot; what falls past the pieces' ends, or through a hole, is lost. `open` marks columns with a hole.
export function heatSpot(top, joules, x, y, spot, p, open = null) {
  const { face } = gridOf(p);
  for (let j = 0; j < NY; j++) { const d = PLATE_Y[j] - y; WY[j] = Math.exp(-d * d / (2 * spot * spot)) / face[j]; }
  const scale = joules / (2 * Math.PI * spot * spot);
  const from = Math.max(0, Math.floor(x + MARGIN - 4 * spot)), to = Math.min(NX - 1, Math.ceil(x + MARGIN + 4 * spot));
  for (let i = from; i <= to; i++) {
    const d = PLATE_X[i] - x, w = Math.exp(-d * d / (2 * spot * spot)) * scale * (open && open[i] ? 1 - HOLE_THROUGH * open[i] : 1);
    if (w <= 0) continue;
    for (let j = 0, c = i * NY; j < NY; j++, c++) top[c] += w * WY[j];
  }
}
export const arcWatts = (amps, gap = ARC_GAP) => amps * (VOLTS[0] + VOLTS[1] * gap) * EFFICIENCY;
export const spotOf = (amps, gap = ARC_GAP) => SPOT[0] + SPOT[1] * amps + SPOT[2] * gap;

// ---- the state ----
// options: piece (a key of PIECES), scrap (true: one begins with a scrap of the same thickness), current (0 to 1, the dial's place)
export function create({ seed = 1, options = {} } = {}) {
  const s = {
    seed: number(seed, 1) >>> 0, rng: (Math.imul(number(seed, 1) >>> 0, 2654435761) ^ 0x9e3779b9) >>> 0,
    tick: 0, piece: (BY[options.piece] ?? PIECES[0]).key, scrap: options.scrap !== false, scraps: 0,
    held: { arc: false, next: false, fresh: false }, // buttons as they stood in the last step
    events: [],                  // what happened in this very step, for sounds and reactions (EVENTS); read it after every step
    end: null,
  };
  clean(s, clamp(number(options.current, placeOf(OPENING))));
  return s;
}
// A new pair of pieces on the bench.
function clean(s, current) {
  const p = pieceOf(s);
  Object.assign(s, {
    phase: 'ready',              // ready, weld, cool, done (a scrap that has set stands there as 'done' until the arc is struck again)
    t: 0,                        // time since the arc was first struck
    off: 0,                      // how long the arc has been out
    ended: -1,                   // since when the torch is at the last tack
    spent: 0,                    // heat laid on so far, J
    torch: { x: 2, was: 2, y: 0, vx: 0, gap: ARC_GAP, auto: true, held: false, lifted: 9, on: false, burn: 0, current, amps: ampsOf(current), power: 0, out: 0, dirty: 0, jitter: 0, dips: 0 },
    rod: { down: false, fresh: false, held: 0, pending: 0, waited: 0, debt: 0, feeding: 0, dabs: 0, lumps: 0, used: 0, since: 9, rhythm: 0.75, x: 2, phase: 0 },
    pool: { on: false, width: 0, a: 0, b: 0, rootA: 0, rootB: 0, front: 0, back: 0, length: 0, depth: 0, height: 0, sag: 0, joined: false },
    // one number per station along the seam
    height: zeros(STATIONS),     // the crown over the sheet's face (over the flat between the two toes in a corner), mm; under 0 it is sunken
    width: zeros(STATIONS),      // the bead's width, mm
    mid: zeros(STATIONS),        // where its middle is, y in mm
    metal: zeros(STATIONS),      // filler laid there, mm2 of cross-section
    ripple: zeros(STATIONS),     // the place in the count of ripples: a crest at each whole number
    rough: zeros(STATIONS),      // how high the ripples stand, mm
    penA: zeros(STATIONS), penB: zeros(STATIONS), // how deep each edge has melted, mm
    fused: zeros(STATIONS),      // 1 where one piece of metal joins both
    liquid: zeros(STATIONS),     // 1 while it is pool
    lump: zeros(STATIONS),       // cold filler lying on it, mm2
    undercut: zeros(STATIONS),   // groove beside the bead, 0 to 1
    sag: zeros(STATIONS),        // 0 to 1: how far it hangs; at 1 it falls through
    hung: zeros(STATIONS),       // the most it has hung, which is how it set
    hole: zeros(STATIONS),       // 1 where it fell through
    long: zeros(STATIONS, 1),    // length of the pool over its width when this set: 1 round, 2 and more drawn out, and the ripples with it
    now: zeros(STATIONS, AMBIENT), peakA: zeros(STATIONS, AMBIENT), peakB: zeros(STATIONS, AMBIENT), // °C: at the joint now; the hottest it has been beside the bead, 3.5 mm out on either piece
    seen: zeros(STATIONS),       // 1 once it has been pool
    pass: zeros(STATIONS),       // 1 once the arc has gone by
    sets: zeros(STATIONS),       // s: how long it has been cold enough to set
    fault: zeros(STATIONS),      // FAULT bits
    // the sheet: NX x NY cells, along the seam first, across it within (PLATE_X, PLATE_Y)
    plate: { top: zeros(NX * NY), root: zeros(NX * NY), peak: zeros(NX * NY, AMBIENT), rest: [0, 0] },
  });
  for (let i = 0; i < STATIONS; i++) {
    const x = STATION_X[i], from = Math.min(x, SEAM - x);
    if (from > TACK) continue;
    // a tack: a short bead, a little lower towards its open end
    const u = clamp((TACK - from) / 1.2), shape = Math.sqrt(u * (2 - u));
    s.width[i] = p.wide * (0.45 + 0.4 * shape); s.metal[i] = baseOf(p, s.width[i], 1) + 0.667 * s.width[i] * 0.09 * p.wide * shape;
    s.penA[i] = p.thick[0] * 0.9; s.penB[i] = p.thick[1] * 0.9; s.fused[i] = 1; s.seen[i] = 1; s.rough[i] = 0.05; s.ripple[i] = x / 1.6; s.height[i] = crownOf(s, i, p);
  }
  // the first tack was made a moment ago and is still warm; both tacks have their colours
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const c = i * NY + j, x = PLATE_X[i], y = PLATE_Y[j], d0 = Math.hypot(x - 2.5, y), d1 = Math.hypot(x - SEAM + 2.5, y);
    const warm = TACK_WARM * Math.exp(-((d0 / 7) ** 2));
    s.plate.top[c] = CV * warm; s.plate.root[c] = CV * warm;
    s.plate.peak[c] = Math.max(AMBIENT, warm, 1500 * Math.exp(-Math.max(0, Math.min(d0, d1) - 0.42 * p.wide) / 2.4));
  }
  s.rod.phase = PHASE_0;
}
// Metal that has to be there before a bead stands over its pieces: the gap, filled as deep as the edges melted, or the corner between two legs. Without a rod it is what the edges themselves give.
function baseOf(p, width, deep) { return p.fillet ? 0.115 * width * width + p.gap * 0.5 : p.rod ? p.gap * Math.min(p.thick[0], p.thick[1]) * Math.min(1, deep) : 0; }
const deepOf = (s, i, p) => Math.max(s.penA[i] / p.thick[0], s.penB[i] / p.thick[1]) + 0.1;
// The crown over the sheet from the metal laid: what is over the base stands on it as a flat arch (two thirds of width times height).
function crownOf(s, i, p) {
  const w = Math.max(0.45 * p.wide, s.width[i]);
  if (!p.rod) { const both = Math.min(s.penA[i], s.penB[i]) / p.thick[1]; return (0.13 * clamp(both * 1.6) - 0.5 * clamp((w / p.wide - 1.08) / 0.5)) * p.thick[1]; } // (the two edges run together into a round corner; more of them than that runs off)
  return clamp((s.metal[i] - baseOf(p, w, deepOf(s, i, p))) / (0.667 * w), -Math.max(...p.thick), 0.9 * p.wide);
}
export const dabOf = (p) => (baseOf(p, p.wide, 1) + 0.667 * p.wide * CROWN * p.wide) * PITCH * p.wide; // metal in one tap, mm3
const lumpHeight = (area) => (area > 0 ? Math.sqrt(area * 1.3) : 0);

// ---- a step ----
// What can happen in a step. Each comes as { type, x } with x in mm along the seam. None of them says that something is about to go wrong, or how to do better.
export const EVENTS = Object.freeze({
  strike: 'the arc is struck', out: 'the arc goes out, by hand, by a touch or at the end', dab: 'a tap of the rod melts in', lump: 'the rod sticks as a frozen lump',
  touch: 'the tungsten touches the metal', hole: 'it falls through at a new place', end: 'the last tack is reached', set: 'the last metal of a scrap has set',
  scrap: 'a new scrap lies on the bench', piece: 'the piece itself lies on the bench', done: 'the run is over',
});
const tell = (s, type, x, more) => { s.events.push({ type, x, ...more }); };
const BRIDGE = new Float64Array(NX), OPEN = new Float64Array(NX), A = new Float64Array(NX), B = new Float64Array(NX), ROOTA = new Float64Array(NX), ROOTB = new Float64Array(NX),
  EA = new Float64Array(NX), EB = new Float64Array(NX), EDGE = new Float64Array(NX), MID = new Float64Array(NX), WEIGHT = new Float64Array(STATIONS);
const stationAt = (x) => clamp(Math.round(x / STATION - 0.5), 0, STATIONS - 1);
// input: { x, y, current (0 to 1), arc, rod, gap, next, fresh }; next: from the scrap to the piece itself; fresh: another scrap. Anything missing stays as it was.
export function step(s, input) {
  const from = input && typeof input === 'object' ? input : {}, burning = s.torch.on, p = pieceOf(s), was = { ...s.held };
  s.held.arc = !!from.arc; s.held.next = !!from.next; s.held.fresh = !!from.fresh;
  s.tick++;
  if (s.events.length) s.events = [];
  if (s.scrap && !s.end) {
    if (s.held.next && !was.next) { s.scrap = false; clean(s, s.torch.current); tell(s, 'piece', 0); return; }
    if ((s.held.fresh && !was.fresh) || (s.phase === 'done' && s.held.arc && !was.arc)) { s.scraps++; clean(s, s.torch.current); tell(s, 'scrap', 0); if (s.held.fresh) return; }
  }
  if (s.phase === 'ready' && !s.scrap && (s.off += STEP) > READY_S) finish(s);
  if (s.phase === 'ready' || s.phase === 'weld') moveTorch(s, from);
  else { s.torch.on = false; s.torch.power = 0; s.rod.feeding = 0; turnTo(s, from); }
  if (s.phase === 'ready' && s.torch.on) { s.phase = 'weld'; s.off = 0; }
  if (s.phase === 'weld') s.t += STEP;

  heat(s, p);
  readPool(s, p);
  warmth(s);
  if (s.phase === 'weld') feed(s, from, p); else s.rod.feeding = 0;
  if (s.phase !== 'done') lay(s, p);
  if (s.phase === 'weld') { touch(s); endOf(s); }
  else if (s.phase === 'cool') { s.off += STEP; if (s.off > COOL_S && !s.liquid.includes(1) || s.off > 4 * COOL_S) finish(s); }
  if (s.torch.on !== burning) tell(s, s.torch.on ? 'strike' : 'out', s.torch.x);
}
const turnTo = (s, from) => { s.torch.current = clamp(number(from.current, s.torch.current)); s.torch.amps = ampsOf(s.torch.current); };
function moveTorch(s, from) {
  const h = s.torch, x = clamp(number(from.x, h.x), -MARGIN / 2, SEAM + MARGIN / 2), y = clamp(number(from.y, h.y), -REACH_Y, REACH_Y);
  const reach = HAND_SPEED * STEP, dx = clamp((x - h.x) * (STEP / (HAND_LAG + STEP)), -reach, reach), dy = clamp((y - h.y) * (STEP / (HAND_LAG_Y + STEP)), -reach, reach);
  h.x += dx; h.y += dy; h.vx += (dx / STEP - h.vx) * (STEP / 0.3);
  turnTo(s, from);
  h.held = !!from.arc;
  h.lifted = h.held ? 0 : h.lifted + STEP;
  h.out = Math.max(0, h.out - STEP); h.dirty = Math.max(0, h.dirty - STEP);
  h.auto = !(typeof from.gap === 'number' && Number.isFinite(from.gap));
  const under = surfaceAt(s, h.x);
  // the automatic arc length: a steady hand at one height over the sheet; after a touch it keeps clear of the metal
  const wanted = h.auto ? Math.max(ARC_GAP, s.ended >= 0 || h.dirty > 0 ? under + 1.5 : s.rod.held > HOLD_AFTER ? 0 : Math.min(under + 0.8, ARC_GAP + LIFTS)) : clamp(from.gap, 0.2, 10);
  h.gap += (wanted - h.gap) * (wanted > h.gap ? 0.35 : 0.04);
  const burning = (h.held || (s.phase === 'weld' && h.lifted < LIFT_GRACE)) && h.out <= 0 && h.gap < 8;
  h.on = burning;
  h.burn = burning ? h.burn + STEP : 0;
  const slope = s.ended >= 0 ? clamp(1 - (s.t - s.ended) / END_FILL) : 1;
  h.power += ((burning ? (0.3 + 0.7 * slope) * arcWatts(h.amps, h.gap) : 0) - h.power) * (burning ? STEP / (CURRENT_LAG + STEP) : 1);
  h.jitter = h.dirty > 0 ? h.jitter * 0.9 + (random(s) - 0.5) * 0.5 : 0;
}
// The metal under the tungsten: the pool's height around it (one dab's swell is rounded off by the arc's push), and any lump.
function surfaceAt(s, x) {
  const here = stationAt(x), lo = Math.max(0, here - 6), hi = Math.min(STATIONS - 1, here + 6);
  let sum = 0;
  for (let i = lo; i <= hi; i++) if (!s.hole[i] && s.height[i] > 0) sum += s.height[i];
  return sum / (hi - lo + 1) + lumpHeight(s.lump[here]);
}

function heat(s, p) {
  const { top, root, peak, rest } = s.plate, per = DX / STATION, touching = p.joint === 'lap' ? 0.12 : 0.04; // (chosen: two pieces that only touch)
  for (let i = 0; i < NX; i++) {
    let joined = 0, open = 0;
    const first = Math.round((i * DX - MARGIN) / STATION);
    for (let k = 0; k < per; k++) {
      const j = first + k;
      if (j < 0 || j >= STATIONS) continue;
      if (s.hole[j]) open += 1 / per; else if (s.fused[j]) joined += 1 / per; else if (s.metal[j] > 0.6) joined += 0.35 / per;
    }
    BRIDGE[i] = Math.max(touching, joined); OPEN[i] = open;
  }
  const h = s.torch;
  if (h.power > 0) { heatSpot(top, h.power * STEP, h.x, h.y + h.jitter, spotOf(h.amps, h.gap) * (h.dirty > 0 ? 1.2 : 1), p, OPEN); s.spent += h.power * STEP; }
  // the rod's cold metal is melted by the pool: its heat comes out of the pool's face within about 0.3 s
  if (s.rod.debt > 0) {
    let melted = 0; const { face } = gridOf(p);
    const lo = Math.max(0, Math.floor(s.rod.x + MARGIN - 4)), hi = Math.min(NX - 1, Math.ceil(s.rod.x + MARGIN + 4));
    for (let c = lo * NY; c < (hi + 1) * NY; c++) melted += meltedOf(top[c]) * DY[c % NY] * DX * face[c % NY];
    if (melted > 0.6) {
      const take = Math.min(s.rod.debt, s.rod.debt * STEP / 0.12 + 0.2, melted * 1.2), each = take / melted;
      for (let c = lo * NY; c < (hi + 1) * NY; c++) top[c] -= each * meltedOf(top[c]);
      s.rod.debt -= take;
    } else s.rod.debt *= 1 - STEP / 0.3;
  }
  conduct(top, root, BRIDGE, p);
  drain(top, root, rest, p);
  for (let c = 0; c < NX * NY; c++) { const t = temperatureOf(top[c]); if (t > peak[c]) peak[c] = t; }
}
// How far the melt runs out over one piece, mm: from the joint's edge, or from the inner edge of a pool that has left the joint, to where the
// temperature between two cells passes the melting point. `at` is the piece's first cell, `way` points outwards.
const T_MELT = (T_SOLID + T_LIQUID) / 2;
let inner = 0; // where that began: 0 on the joint, further out for a pool beside it
function meltedReach(layer, at, way) {
  inner = 0;
  let share = meltedOf(layer[at]);
  if (share <= 0) { // the joint's edge is solid: is there a pool further out?
    let j = 1;
    while (j < NS && layer[at + way * j] <= H_SOLID) j++;
    if (j === NS) return 0;
    inner = Math.abs(PLATE_Y[(at % NY) + way * j]) - CELLS[j] / 2; at += way * j; share = meltedOf(layer[at]);
  }
  const near = at % NY;
  let c = at, y = Math.abs(PLATE_Y[near]), t = Math.max(T_MELT, temperatureOf(layer[c])), last = way < 0 ? 0 : NY - 1;
  while (c % NY !== last) {
    const next = temperatureOf(layer[c + way]), far = Math.abs(PLATE_Y[(c + way) % NY]);
    if (next < T_MELT) return share * Math.max(0, y + (far - y) * (t - T_MELT) / Math.max(1, t - next) - inner);
    c += way; y = far; t = next;
  }
  return share * (HALF - inner);
}
function readPool(s, p) {
  const { top, root } = s.plate, q = s.pool, { face, root: low } = gridOf(p), a0 = NS - 1, b0 = NS;
  for (let i = 0; i < NX; i++) {
    const row = i * NY;
    ROOTA[i] = meltedReach(root, row + a0, -1); ROOTB[i] = meltedReach(root, row + b0, 1);
    const a = A[i] = meltedReach(top, row + a0, -1), aFrom = inner, b = B[i] = meltedReach(top, row + b0, 1), bFrom = inner;
    MID[i] = ((b > 0 ? bFrom + b : -aFrom) + (a > 0 ? -aFrom - a : bFrom)) / 2;
    EA[i] = meltedOf(top[row + a0]) * face[a0] + meltedOf(root[row + a0]) * low[a0];
    EB[i] = meltedOf(top[row + b0]) * face[b0] + meltedOf(root[row + b0]) * low[b0];
    EDGE[i] = (temperatureOf(top[row + a0]) + temperatureOf(top[row + b0])) / 2;
  }
  let at = clamp(Math.round(s.torch.x + MARGIN - 0.5), 0, NX - 1);
  for (const k of [at - 1, at + 1, at - 2]) if (k >= 0 && k < NX && A[k] + B[k] > A[at] + B[at]) at = k;
  q.on = A[at] + B[at] > 0.3;
  q.width = q.a = q.b = q.rootA = q.rootB = q.length = 0; q.front = q.back = s.torch.x;
  if (q.on) {
    let lo = at, hi = at;
    while (lo > 0 && A[lo - 1] + B[lo - 1] > 0.15) lo--;
    while (hi < NX - 1 && A[hi + 1] + B[hi + 1] > 0.15) hi++;
    for (let i = lo; i <= hi; i++) {
      const w = A[i] + B[i];
      if (w > q.width) { q.width = w; q.a = A[i]; q.b = B[i]; }
      q.rootA = Math.max(q.rootA, ROOTA[i]); q.rootB = Math.max(q.rootB, ROOTB[i]);
      q.length += Math.min(1, w / 1.5);
    }
    q.front = PLATE_X[hi] - 0.5 + Math.min(1, (A[hi] + B[hi]) / 1.5); q.back = q.front - q.length;
    q.depth = Math.min(1, q.width / p.wide);
  } else q.depth = 0;
}

function feed(s, from, p) {
  const r = s.rod, q = s.pool, dab = dabOf(p), down = p.rod && (from.rod === true || number(from.rod, 0) > 0.5);
  r.since += STEP;
  // (while the arc is out the hand keeps the rod back)
  if (s.torch.out > 0 || !p.rod) { r.down = down; r.pending = 0; r.waited = 0; return; }
  if (down && !r.down) { const soon = r.dabs > 0 && r.since < SOON; r.pending = Math.min(r.pending + (soon ? SOON_SHARE : 1) * dab, 2 * dab); r.held = 0; r.fresh = r.fresh || !soon; }
  if (down) { r.held += STEP; if (r.held > HOLD_AFTER) r.pending += HOLD_DABS * dab * STEP; }
  r.down = down; r.feeding = 0;
  if (r.pending <= 0) return;
  // the rod goes in at the pool's leading edge
  const lead = q.on ? clamp(q.front - 0.25 * p.wide, s.torch.x - 1.5, s.torch.x + 2) : s.torch.x + 1;
  r.x = clamp(lead, 0.5, SEAM - 0.5);
  if (q.on && q.width >= COLD_POOL * p.wide && s.torch.on) {
    const give = Math.min(r.pending, Math.max(dab / DAB_TIME, r.pending / DAB_TIME) * STEP);
    let sum = 0;
    const here = stationAt(r.x), lo = Math.max(0, here - 10), hi = Math.min(STATIONS - 1, here + 8), wide = 1.2 * p.wide;
    for (let i = lo; i <= hi; i++) { const d = STATION_X[i] - r.x; sum += WEIGHT[i] = s.liquid[i] && !s.hole[i] ? Math.exp(-d * d / wide) : 0; }
    if (sum > 1.2) {
      for (let i = lo; i <= hi; i++) s.metal[i] += give / STATION * WEIGHT[i] / sum;
      if (r.fresh || r.since > HOLD_RIPPLE && r.held > HOLD_AFTER) markDab(s);
      r.pending -= give; r.debt += give * HEAT_IN; r.feeding = 1; r.used += give; r.waited = 0;
      if (r.pending < 1e-6) r.pending = 0;
      return;
    }
  }
  r.waited += STEP;
  if (r.waited > ROD_WAIT) { // no pool to take it: it freezes on where it touched
    const here = stationAt(r.x), n = Math.round(LUMP_LONG / STATION), give = Math.min(r.pending, dab);
    for (let k = 0; k < n; k++) { const i = here - (n >> 1) + k; if (i >= 0 && i < STATIONS) s.lump[i] += give / LUMP_LONG; }
    r.pending = 0; r.waited = 0; r.fresh = false; r.lumps++; r.since = 0; tell(s, 'lump', r.x); r.used += give;
  }
}
// A dab begins a new ripple; the stations that have set since the last one share out the last count between them.
const PHASE_0 = Math.ceil(TACK / 1.6);
function markDab(s) {
  const r = s.rod, n = r.phase;
  let count = 0;
  for (let i = 0; i < STATIONS; i++) if (!s.liquid[i] && Math.floor(s.ripple[i]) === n && STATION_X[i] > TACK) count++;
  for (let i = 0, k = 0; i < STATIONS; i++) if (!s.liquid[i] && Math.floor(s.ripple[i]) === n && STATION_X[i] > TACK) s.ripple[i] = n + (k++ + 0.5) / count;
  if (r.phase > PHASE_0 && r.since < 3) r.rhythm += (r.since - r.rhythm) * 0.4;
  if (r.fresh) { r.dabs++; tell(s, 'dab', r.x); }
  r.phase = n + 1; r.since = 0; r.fresh = false;
}

const TOE = 3; // the cell from 3 to 4 mm out: beside the bead's toe
const beside = (field, c, j, u) => field[c * NY + j] * (1 - u) + field[(c + 1) * NY + j] * u;
function warmth(s) {
  for (let i = 0; i < STATIONS; i++) {
    const at = STATION_X[i] + MARGIN - 0.5, c = Math.min(NX - 2, Math.floor(at)), u = at - c;
    s.now[i] = EDGE[c] * (1 - u) + EDGE[c + 1] * u;
    s.peakA[i] = beside(s.plate.peak, c, NS - 1 - TOE, u); s.peakB[i] = beside(s.plate.peak, c, NS + TOE, u);
  }
}
// How far one side hangs over what it can hold: a sheet whose root is melted wide. Plate holds itself.
const PLATE = 3.5; // chosen, mm: from here on a piece is plate
const overhang = (p, side, reach) => (p.thick[side] > PLATE ? 0 : (reach - HANG[0] * p.wide) / (HANG[1] * p.thick[side] + HANG[2]));
function lay(s, p) {
  const r = s.rod, bite = COLD_POOL * p.wide, ways = p.thick[0] * (p.through ? 2 : 1) + p.thick[1], slow = (SETS[0] + SETS[1] * Math.min(...p.thick)) * clamp((s.torch.amps / (TAIL[0] * ways ** TAIL[1])) ** TAIL[2], TAIL[3], TAIL[4]);
  for (let i = 0; i < STATIONS; i++) {
    const at = STATION_X[i] + MARGIN - 0.5, c = Math.min(NX - 2, Math.floor(at)), u = at - c, v = 1 - u;
    const a = A[c] * v + A[c + 1] * u, b = B[c] * v + B[c + 1] * u, w = a + b;
    const was = s.liquid[i];
    if (!was && w < WET) { if (s.sag[i] > 0 && !s.hole[i]) s.sag[i] = Math.max(0, s.sag[i] - STEP); continue; }
    if (s.hole[i]) { s.liquid[i] = 0; continue; }
    const wet = w > (was ? 0.7 * WET : WET);
    if (wet) {
      s.liquid[i] = 1; s.seen[i] = 1; s.sets[i] = 0;
      if (w > s.width[i]) { s.width[i] = w; }
      const wc = (A[c] + B[c]) * v, wd = (A[c + 1] + B[c + 1]) * u;
      if (w > 0.85 * s.width[i]) s.mid[i] += ((MID[c] * wc + MID[c + 1] * wd) / (wc + wd) - s.mid[i]) * 0.25; // (its middle is where it was widest)
      const ea = EA[c] * v + EA[c + 1] * u, eb = EB[c] * v + EB[c + 1] * u;
      if (ea > s.penA[i]) s.penA[i] = ea;
      if (eb > s.penB[i]) s.penB[i] = eb;
      if (s.lump[i] > 0 && w > bite) { const melt = Math.min(s.lump[i], 10 * STEP); s.lump[i] -= melt; s.metal[i] += melt; r.debt += melt * STATION * HEAT_IN; }
      // the root hangs when it is melted too wide, and falls when it has hung too long
      const over = Math.max(overhang(p, 0, ROOTA[c] * v + ROOTA[c + 1] * u), overhang(p, 1, ROOTB[c] * v + ROOTB[c + 1] * u)), soft = SOFT[0] + Math.min(2, (temperatureOf(s.plate.top[c * NY + (p.thick[1] <= p.thick[0] ? NY - 3 : 2)]) - AMBIENT) / SOFT[1]);
      s.sag[i] = clamp(s.sag[i] + STEP * (over > 0 ? Math.min(HANG_FAST, (0.15 + over) * soft) : -0.8));
      if (s.sag[i] > s.hung[i]) s.hung[i] = s.sag[i]; else s.hung[i] += (s.sag[i] - s.hung[i]) * STEP / 0.5;
      if (s.sag[i] >= 1) { if (!s.hole[i - 1] && !s.hole[i + 1]) tell(s, 'hole', STATION_X[i]); s.hole[i] = 1; s.liquid[i] = 0; s.fused[i] = 0; s.height[i] = -Math.min(...p.thick); s.metal[i] = 0; continue; }
      s.fused[i] = joins(s, i, p);
    } else if (was && (s.sets[i] += STEP) > slow) set(s, i, p);
  }
  if (s.torch.on) for (let i = stationAt(s.torch.was), to = stationAt(s.torch.x); ; i += i < to ? 1 : -1) { s.pass[i] = 1; if (i === to) break; }
  s.torch.was = s.torch.x;
  // the pool levels itself
  for (let pass = 0; pass < LEVEL_PASSES; pass++) for (let i = 0; i + 1 < STATIONS; i++) if (s.liquid[i] && s.liquid[i + 1]) {
    const q = LEVEL * (s.metal[i] - s.metal[i + 1]); s.metal[i] -= q; s.metal[i + 1] += q;
  }
  for (let i = 0; i < STATIONS; i++) if (s.liquid[i]) s.height[i] = crownOf(s, i, p) - 0.35 * s.sag[i] * Math.min(p.thick[1], 2);
  if (s.pool.on) { let i = stationAt(s.pool.back); while (i > 0 && s.liquid[i - 1]) i--; s.pool.back = Math.min(s.pool.back, STATION_X[i] - STATION / 2); s.pool.length = s.pool.front - s.pool.back; } // (its tail, still wet)
  s.pool.sag = 0;
  for (let i = 0; i < STATIONS; i++) if (s.liquid[i] && s.sag[i] > s.pool.sag) s.pool.sag = s.sag[i];
  const here = stationAt(s.torch.x), behind = stationAt(s.torch.x - 0.45 * p.wide);
  s.pool.height += (s.height[behind] - s.pool.height) * (STEP / 0.3);
  s.pool.joined = s.pool.on && s.fused[here] === 1;
}
const need = (p, side) => Math.min(DEEP[1], DEEP[0] * p.thick[side]);
const wetted = (s, i, p) => s.metal[i] >= (p.rod ? 0.55 * (baseOf(p, 0.8 * p.wide, 0.8)) : 0); // enough metal to close the gap
const joins = (s, i, p) => (s.penA[i] >= need(p, 0) && s.penB[i] >= need(p, 1) && wetted(s, i, p) ? 1 : 0);
// A station sets: whether it joins now that the pool has levelled, its ripple, and what is wrong with it.
function set(s, i, p) {
  const r = s.rod, w = s.pool.width;
  s.liquid[i] = 0;
  s.fused[i] = joins(s, i, p);
  s.height[i] = crownOf(s, i, p) - 0.35 * s.hung[i] * Math.min(p.thick[1], 2);
  if (s.pool.on && w > 0.5) s.long[i] = clamp(s.pool.length / w, 0.8, 4);
  if (p.rod) { s.ripple[i] = r.phase + Math.min(0.96, r.since / Math.max(0.3, r.rhythm)); s.rough[i] = clamp(0.03 + 0.14 * Math.min(1, r.rhythm / 1.1) * (r.since < 2 ? 1 : 0.3), 0.02, 0.2); }
  else { s.ripple[i] = PHASE_0 + STATION_X[i] / (0.24 * p.wide); s.rough[i] = 0.075; } // (without a rod the pool sets in fine even ripples)
  judge(s, i, p);
}
const GROOVE = Object.freeze({ wide: [1.06, 0.35], long: [2.0, 0.8], hollow: 0.05 }); // chosen: from which share of the right width, or from which length over width, the metal runs away from its edges faster than it is fed
function judge(s, i, p) {
  let f = s.fault[i] & FAULT.DIP;
  const a = s.penA[i] >= need(p, 0), b = s.penB[i] >= need(p, 1), h = s.height[i], w = s.width[i];
  if (s.hole[i]) { s.fault[i] = f | FAULT.HOLE; return; }
  if (!a && !b) f |= Math.abs(s.mid[i]) > 0.3 * p.wide ? FAULT.SIDE : FAULT.COLD; else if (!a || !b) f |= FAULT.SIDE;
  if (a && b && !wetted(s, i, p)) f |= FAULT.BARE;
  const hollow = clamp((GROOVE.hollow * p.wide - h) / (0.13 * p.wide));
  s.undercut[i] = !p.rod ? clamp((s.long[i] - GROOVE.long[0]) / GROOVE.long[1]) * clamp(w / p.wide) : hollow * Math.max(clamp((w / p.wide - GROOVE.wide[0]) / GROOVE.wide[1]), clamp((s.long[i] - GROOVE.long[0]) / GROOVE.long[1]));
  if (s.undercut[i] > 0.3) f |= FAULT.UNDERCUT;
  if (w > (1 + p.within) * p.wide) f |= FAULT.WIDE; else if (w < (1 - p.within) * p.wide) f |= FAULT.SMALL;
  if (Math.abs(s.mid[i]) > 0.19 * p.wide) f |= FAULT.OFF;
  if (h > 0.30 * p.wide) f |= FAULT.TALL;
  if (s.hung[i] > 0.45) f |= FAULT.SUNK;
  if (s.lump[i] > 0.4) f |= FAULT.LUMP;
  s.fault[i] = f;
}

function touch(s) {
  const h = s.torch;
  if (!h.on || surfaceAt(s, h.x) < h.gap - TOUCH || (h.auto && s.ended >= 0)) return;
  tell(s, 'touch', h.x);
  h.dips++; h.out = DIP_OUT; h.dirty = DIP_OUT + DIRTY; h.on = false; h.power = 0;
  const here = stationAt(h.x);
  for (let i = Math.max(0, here - 1); i <= Math.min(STATIONS - 1, here + 1); i++) s.fault[i] |= FAULT.DIP;
}
function endOf(s) {
  const h = s.torch;
  s.off = h.on || h.out > 0 ? 0 : s.off + STEP;
  if (s.ended < 0 && h.x > SEAM - END_ZONE && h.on) { s.ended = s.t; tell(s, 'end', h.x); }
  if ((s.ended >= 0 && (s.t - s.ended > END_FILL || s.off > LIFT_GRACE)) || s.t > MAX_S || s.off > (s.scrap ? 0.4 : IDLE_S)) { s.phase = 'cool'; s.off = 0; h.on = false; h.power = 0; } // (a scrap is done as soon as the arc is put out: the next one is struck on a new scrap)
}

// ---- the inspection ----
// What a shop does with a practice piece: look at it, cut it and look at the cut, and bend it until it stands at a right angle or breaks. It says what happened to the piece, and never what to set.
export const FIRST = Math.round(TACK / STATION), LAST = STATIONS - FIRST;
export const BEND = 90;            // degrees
const PASS = Object.freeze({ look: 0.6, section: 0.85, gap: 4 }); // chosen: share of the seam that has to look right and to be melted deep enough; mm that may be open in one place before the bend breaks it
const SCORE = Object.freeze({ look: 3500, section: 3500, bend: 3000 }); // chosen
export const FOUND = Object.freeze({ hole: 'Burned through', cold: 'Lack of fusion', side: 'Fused to one side only', bare: 'Gap not filled', lump: 'Rod not melted in', undercut: 'Undercut', sunk: 'Sunken bead', wide: 'Wide, flat bead', small: 'Small bead', off: 'Bead beside the joint', tall: 'Metal heaped up', dip: 'Tungsten in the metal', uneven: 'Uneven bead', open: 'Not welded' });
export function inspect(s) {
  const p = pieceOf(s), n = LAST - FIRST, count = { hole: 0, cold: 0, side: 0, bare: 0, lump: 0, undercut: 0, sunk: 0, wide: 0, small: 0, off: 0, tall: 0, dip: 0, uneven: 0, open: 0 };
  let fused = 0, clean = 0, deep = 0, w1 = 0, w2 = 0, h1 = 0, h2 = 0, m1 = 0, m2 = 0, laid = 0, run = 0, gap = 0, at = -1;
  for (let i = FIRST; i < LAST; i++) {
    const f = s.fault[i], blank = !s.seen[i] && !s.hole[i];
    if (blank) count[s.pass[i] ? 'cold' : 'open']++;
    if (f & FAULT.HOLE) count.hole++; if (f & FAULT.COLD && !blank) count.cold++; if (f & FAULT.SIDE) count.side++; if (f & FAULT.BARE) count.bare++; if (f & FAULT.LUMP) count.lump++;
    if (f & FAULT.UNDERCUT) count.undercut++; if (f & FAULT.SUNK) count.sunk++; if (f & FAULT.WIDE) count.wide++; if (f & FAULT.SMALL) count.small++; if (f & FAULT.OFF) count.off++; if (f & FAULT.TALL) count.tall++; if (f & FAULT.DIP) count.dip++;
    if (s.fused[i]) { fused++; run = 0; deep += Math.min(1, s.penA[i] / need(p, 0), s.penB[i] / need(p, 1)); } else { run += STATION; if (run > gap) { gap = run; at = STATION_X[i] - run / 2; } }
    if (!blank && !(f & ~(FAULT.COLD | FAULT.SIDE))) clean++;
    if (!s.hole[i] && !blank) { laid++; w1 += s.width[i]; w2 += s.width[i] ** 2; h1 += s.height[i]; h2 += s.height[i] ** 2; m1 += s.mid[i]; m2 += s.mid[i] ** 2; }
  }
  const spread = (sum, squares) => (laid ? Math.sqrt(Math.max(0, squares / laid - (sum / laid) ** 2)) / p.wide : 1), even = clamp(1.10 - 3.4 * spread(w1, w2) - 5 * spread(h1, h2) - 3 * spread(m1, m2)) * Math.min(1, laid / (0.8 * n));
  if (even < 0.6) count.uneven = Math.round(n * (1 - even) * 0.4);
  const size = clamp(1.06 - 4 * Math.abs(w1 / Math.max(1, laid) / p.wide - 1)), look = clamp(clean / n) * (0.4 + 0.35 * even + 0.25 * size), section = deep / n, angle = gap <= PASS.gap ? BEND * clamp(fused / n / 0.9) : Math.max(5, Math.round(BEND * 0.8 * clamp(1 - (gap - PASS.gap) / 22) * clamp(fused / n / 0.9)));
  const worst = Object.entries(count).filter(([, v]) => v * STATION >= 2).sort((x, y) => y[1] * (y[0] === 'hole' ? 3 : 1) - x[1] * (x[0] === 'hole' ? 3 : 1)).map(([k]) => k), round = (v) => Math.round(v * 1000) / 1000;
  return { look: round(look), section: round(section), angle: Math.round(angle), even: round(even), fused: round(fused / n), gap: round(gap), at, worst, passes: { look: look >= PASS.look, section: section >= PASS.section, bend: angle >= BEND - 0.5 },
    faults: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, round(v / n)])) };
}
function finish(s) {
  const p = pieceOf(s); s.torch.on = false; s.torch.power = 0; s.pool.on = false; s.phase = 'done';
  for (let i = 0; i < STATIONS; i++) if (s.liquid[i]) set(s, i, p); else if (i >= FIRST && i < LAST) { if (s.seen[i] || s.hole[i]) judge(s, i, p); else { s.fault[i] |= FAULT.COLD; if (s.lump[i] > 0.4) s.fault[i] |= FAULT.LUMP; } }
  if (s.scrap) { tell(s, 'set', s.torch.x); return; }
  tell(s, 'done', s.torch.x);
  const r = inspect(s), ok = r.passes.look && r.passes.section && r.passes.bend;
  s.end = { ok, score: Math.round(SCORE.look * r.look + SCORE.section * r.section + SCORE.bend * r.angle / BEND), ...r, dips: s.torch.dips, time: Math.round(s.t * 10) / 10, scraps: s.scraps + 1, piece: p.key };
}
export const result = (s) => s.end;

// ---- what one sees ----
// Only what the picture shows (weld-shade.js draws each of these): the puddle's reach on either piece, its length, how high it stands or how low it hangs, whether it has closed the gap, how long the
// arc has been burning; the bead behind it; where the torch is; the figure on the machine. Every player here gets this and nothing else (tested), so what a bot can do, somebody who looks can do.
export const seen = (s) => ({ phase: s.phase, scrap: s.scrap, arc: s.torch.on, burn: s.torch.burn, x: s.torch.x, y: s.torch.y, amps: s.torch.amps, pool: s.pool.on, a: s.pool.a, b: s.pool.b, long: s.pool.on ? s.pool.length : 0, high: s.pool.height, hangs: s.pool.sag, joined: s.pool.joined, hole: s.hole[stationAt(s.torch.x)] === 1, thick: written(pieceOf(s)), rod: pieceOf(s).rod, metal: s.metal[stationAt(s.torch.x - 1)] > 0.3 });

// ---- for the drawing ----
// Per station, STATION_STRIDE numbers, ready for a data texture (4 texels of RGBA) or attributes:
// height, width, mid, ripple | rough, fused, liquid, hole | now, long, deep (0 to 1, of either piece the less), lump | undercut, sag, seen, bare
export const STATION_STRIDE = 16;
export function fillStations(s, out) {
  const p = pieceOf(s), nA = need(p, 0), nB = need(p, 1);
  for (let i = 0, o = 0; i < STATIONS; i++, o += STATION_STRIDE) {
    out[o] = s.height[i]; out[o + 1] = s.width[i]; out[o + 2] = s.mid[i]; out[o + 3] = s.ripple[i];
    out[o + 4] = s.rough[i]; out[o + 5] = s.fused[i]; out[o + 6] = s.liquid[i]; out[o + 7] = s.hole[i];
    out[o + 8] = s.now[i]; out[o + 9] = s.long[i]; out[o + 10] = Math.min(1, s.penA[i] / nA, s.penB[i] / nB); out[o + 11] = s.lump[i];
    out[o + 12] = s.undercut[i]; out[o + 13] = s.liquid[i] ? s.sag[i] : s.hung[i]; out[o + 14] = s.seen[i]; out[o + 15] = p.rod && !wetted(s, i, p) ? 1 : 0;
  }
  return out;
}
// Per cell of the sheet two numbers, the temperature now and the hottest it has been (for its colour), °C; cells in the order of PLATE_X, then PLATE_Y.
export function fillPlate(s, out) {
  const { top, peak } = s.plate;
  for (let c = 0; c < NX * NY; c++) { out[2 * c] = temperatureOf(top[c]); out[2 * c + 1] = peak[c]; }
  return out;
}

// ---- the hands ----
export const PHONE = Object.freeze({
  dragMm: 0.22,        // chosen: mm along the seam per CSS px of the right thumb's drag; relative, so the thumb may start anywhere, with a new grip now and then
  dragAcrossMm: 0.045, // chosen: mm across it per px
  thumbPx: 4,          // assumed, not measured: how far a steady thumb misses on glass, one sigma
  react: 0.25,         // s: seeing to moving (textbook: about a quarter of a second)
});
// Keys. An arrow knows only on and off, a weld wants a steady pace. So the key pushes and the hand has weight: held, the torch gathers pace, let go it runs out in about half a second, and who presses in an even
// beat goes along evenly, faster with longer presses. A touch is a fifth of a millimetre. Nothing here looks at the puddle or helps with it. W and S turn the current: a touch is one tooth, held it runs.
export const KEYS = Object.freeze({
  quick: 5.5, gather: 1.4, // chosen: mm/s at last, s until two thirds of it
  tap: 0.09,           // s: a key touched for less than this counts as this long
  stop: 0.45,          // chosen: s until a hand let go has lost two thirds of its pace
  across: 1.6,         // mm/s
  tooth: 0.0085, hold: 0.25, run: 0.17, // share of the dial for one touch (under 3 % more or less), s until a held key runs, shares of the dial a second then
});
export const WHEEL = 0.0125;       // chosen: a notch of the wheel, share of the dial (4 %)
export const keyHand = () => ({ along: 0, v: 0, owed: 0, turn: 0, turned: 0 });
// hand: { x, y, current } is changed in place; k: keyHand(); along, across, turn: -1, 0 or 1
export function byKeys(hand, k, { along = 0, across = 0, turn = 0 }) {
  if (along && along !== k.along) k.owed = KEYS.tap;
  k.along = along; k.owed = Math.max(0, k.owed - STEP); if (along) k.way = along;
  const going = along || (k.owed > 0 ? k.way : 0);
  k.v += (going * KEYS.quick - k.v) * STEP / ((going && going * k.v >= 0 ? KEYS.gather : KEYS.stop) + STEP); if (Math.abs(k.v) < 0.01) k.v = 0;
  hand.x = clamp(hand.x + k.v * STEP, 0, SEAM);
  if (across) hand.y = clamp(hand.y + across * KEYS.across * STEP, -REACH_Y, REACH_Y);
  if (turn) { if (turn !== k.turn) { k.turned = 0; hand.current += turn * KEYS.tooth; } else if ((k.turned += STEP) > KEYS.hold) hand.current += turn * KEYS.run * STEP; hand.current = clamp(hand.current); }
  k.turn = turn;
}

// ---- players ----
// A player made of numbers. It is given what seen() says, a reaction time late and a little wrong, and nothing else: no best current, no fault, no score. It comes to the bench with the dial where it
// stands for everybody, turns it until a puddle forms, looks how wide, how long and how even that is, and goes to the piece itself when a scrap has gone well for a while. Of the piece it knows
// what the drawing says: how thick it is.
//   react  s from seeing to moving        see    error of its eye, share        look  s between two judgements of the puddle     gain  how much of what is wrong it corrects in one go
//   dead   share of the width it lets pass  tap   unevenness of its dabs        shake mm that its hand trembles                 pace  what it takes for a usual pace, mm/s
//   aims   whether it brings the torch over the colder piece                    tries scraps it takes at most                  sure  s that a scrap has to go well
export const PLAYERS = Object.freeze({
  good: Object.freeze({ react: 0.28, see: 0.05, look: 0.55, gain: 0.55, dead: 0.06, tap: 0.10, shake: 0.12, pace: 2.2, aims: 1, tries: 4, sure: 5 }),
  middling: Object.freeze({ react: 0.40, see: 0.12, look: 1.1, gain: 0.5, dead: 0.13, tap: 0.25, shake: 0.25, pace: 2.6, aims: 0.6, tries: 2, sure: 3 }),
  poor: Object.freeze({ react: 0.60, see: 0.25, look: 2.4, gain: 0.5, dead: 0.28, tap: 0.5, shake: 0.45, pace: 3.4, aims: 0, tries: 1, sure: 1 }),
});
export function player(profile) {
  const p = { ...PLAYERS.middling, ...profile }; let me = null;
  const next = () => random(me), spread = () => (next() + next() + next() - 1.5) / 0.5; // one sigma is 1
  const afresh = (k) => { me.x = 2; me.y = me.y ?? 0; me.go = -1; me.t = 0; me.v = 0; me.look = 0.5; me.tapX = 2.6; me.tapEnd = 0; me.well = 0; me.after = 0; me.seen = []; me.kind = k; };
  return (s) => {
    if (!me || me.seed !== s.seed || s.tick < me.tick) { me = { seed: s.seed, rng: (Math.imul(s.seed + 77, 2246822519) ^ 0x51ed270b) >>> 0, place: s.torch.current, tries: 0, y: 0, pace: p.pace }; afresh(''); me.pace *= 1 + 0.06 * spread(); }
    me.tick = s.tick; me.t += STEP;
    // what it sees, `react` seconds old
    me.seen.push(seen(s)); if (me.seen.length > Math.round(p.react / STEP)) me.seen.shift(); const o = me.seen[0], now = `${o.scrap}`;
    if (me.kind !== now) { afresh(now); me.seen.push(o); }
    const out = (more) => ({ x: me.x, y: me.y, current: me.place, arc: true, rod: false, next: false, ...more });
    if (o.phase === 'cool') { me.after = 0; return out({ arc: false }); }
    if (o.phase === 'done') { if (!o.scrap) return out({ arc: false }); me.after += STEP; if (me.after < 0.9) return out({ arc: false }); const tries = ++me.tries; afresh(now); if (tries >= p.tries) { me.kind = ''; return out({ arc: false, next: true }); } return out(); } // (looks at the scrap, then another one, or the piece)
    if (o.scrap && me.well > p.sure) { me.kind = ''; me.well = 0; return out({ arc: false, next: true }); }
    const thin = parseFloat(o.thick), right = 2.9 + 0.85 * thin, usual = clamp(1.15 - 0.075 * thin, 0.6, 1.1), wide = (o.a + o.b) * (1 + p.see * spread() * 0.4), turn = (k) => { me.place = clamp(placeOf(ampsOf(number(s.torch.current, me.place)) * k)); }; // (from where its dial stands now)
    // the first puddle: it waits until there is one, and turns the dial up while none comes
    if (me.go < 0) { if (o.pool && wide > 0.8 * right) me.go = me.t; else if (o.arc && me.t > Math.max(me.look, 1.5)) { me.look = me.t + p.look; turn(wide > 0.45 * right ? 1.06 : 1.16); } }
    else {
      const slim = o.long / Math.max(0.5, o.a + o.b), off = (right - wide) / right;
      let pace = me.pace * usual; if (wide < 0.55 * right) pace *= 0.35; else if (o.hangs > 0.3 || wide > 1.35 * right) pace *= 1.5; // (it waits for a puddle that has nearly gone, and hurries on from one that hangs)
      me.v += (pace - me.v) * STEP / 0.25; me.x = Math.min(SEAM + 1, me.x + me.v * STEP);
      if (me.t > me.look && me.t > me.go + 0.8) {
        me.look = me.t + p.look * (0.8 + 0.4 * next());
        if (off > 0.12 && o.amps > 0.96 * AMPS[1]) me.pace = Math.max(1.1, me.pace * 0.88); // (the machine has no more to give)
        else if (slim > 2.5 && wide < right) me.pace = Math.max(1.1, me.pace * 0.88); else if (slim < 1.3 && wide > 0.8 * right) me.pace = Math.min(3.6, me.pace * 1.08);
        if (o.hangs > 0.3) turn(0.93); else if (Math.abs(off) > p.dead) turn(1 + clamp(p.gain * off, -0.14, 0.14));
        if (p.aims > next()) { if (o.a < 0.62 * o.b) me.y -= 0.25; else if (o.b < 0.62 * o.a) me.y += 0.25; me.y = clamp(me.y, -2, 2); }
      }
      me.well = Math.abs(off) < Math.max(0.16, p.dead * 1.3) && o.hangs < 0.2 && o.joined ? me.well + STEP : Math.max(0, me.well - 2 * STEP);
    }
    // the rod: a dab every so many millimetres, not into a small puddle and not onto a heap
    const at = me.x; let rod = me.t < me.tapEnd;
    if (o.rod && !rod && me.go >= 0 && at > me.tapX && at < SEAM - 1) { if (wide > 0.62 * right && o.high < 0.2 * right) { rod = true; me.tapEnd = me.t + 0.08; me.tapX = Math.max(me.tapX, at - 1) + 0.36 * right * Math.max(0.4, 1 + p.tap * spread()); } }
    if (s.tick % 5 === 0) { me.sx = p.shake * spread() * 0.5; me.sy = p.shake * spread(); }
    return out({ x: clamp(me.x + (me.sx ?? 0), 0, SEAM + 1), y: clamp(me.y + (me.sy ?? 0), -REACH_Y, REACH_Y), rod });
  };
}
// skill 0 poor, 0.5 middling, 1 good, mixed in between.
export function bot(skill = 1) {
  const k = clamp(number(skill, 1)), [a, b, u] = k < 0.5 ? [PLAYERS.poor, PLAYERS.middling, k * 2] : [PLAYERS.middling, PLAYERS.good, k * 2 - 1];
  return player(Object.fromEntries(Object.keys(a).map((key) => [key, a[key] + (b[key] - a[key]) * u])));
}
