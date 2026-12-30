// The rules of the TIG play: two separate pieces of steel, a seam to close, and three things to do at once: the current, the torch and the
// filler rod. No THREE, no DOM, no clock, no Math.random. Everything here is a game: the sizes, powers and windows are textbook values or chosen
// for play, none of them is a setting, a material or a result of the project (tools/studio-play-20270119/weld.md says which is which).
//
// Lengths are mm, times s, temperatures °C, heat in J. `x` runs along the seam from 0 to SEAM; `y` runs across it, negative on piece A, positive
// on piece B, 0 on the joint. The sheet may be drawn flat or folded into a corner: y is then the distance from the corner along either piece.

export const STEP = 1 / 60;

// ---- the two pieces ----
export const SEAM = 72;            // chosen: 24 s at PACE, the 20 to 30 s that a visitor gives it
export const MARGIN = 4;           // chosen: the pieces run on this far past both ends of the seam
export const TACK = 5;             // chosen: length of the tack that is already there at each end
export const THICK = 2.4;          // chosen: 3/32 in sheet, a usual practice thickness
export const GAP = 0.8;            // chosen: the open joint between the pieces, wide enough to be seen as a gap (a third of the thickness)
export const STATION = 0.5;        // chosen: spacing of the bead's stations
export const STATIONS = SEAM / STATION;
export const DX = 1;               // chosen: the heat grid along the seam (stability: see CONDUCT_LIMIT)
export const NX = SEAM / DX + 2 * MARGIN / DX;
// Cells of one piece from the joint outwards: fine where the pool is, coarse where only the colours are.
export const CELLS = Object.freeze([1, 1, 1, 1, 1, 1, 1.3, 1.7, 2.2, 3, 4]);
export const NS = CELLS.length;
export const NY = 2 * NS;
export const HALF = CELLS.reduce((sum, d) => sum + d, 0);   // width of each piece, 18.2 mm (small, so it warms up; a drawing may go on past it in its last cell's colour)
const DY = [...CELLS].reverse().concat(CELLS);
// The cells' middles: PLATE_X along the seam, PLATE_Y across it (the gap itself left out: a drawing adds GAP / 2 on each side).
export const PLATE_X = Object.freeze(Array.from({ length: NX }, (unused, i) => (i + 0.5) * DX - MARGIN));
export const PLATE_Y = Object.freeze((() => { const out = []; let at = 0; for (const d of CELLS) { out.push(at + d / 2); at += d; } return out.map((v) => -v).reverse().concat(out); })());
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
const LAYER = THICK / 2;           // two layers: the face the arc is on, and the root
const LOSS = 1.5e-5;               // textbook: air on a plate, W/mm2 K
const RADIATE = 0.7 * 5.67e-14;    // textbook: emissivity 0.7 x Stefan-Boltzmann, W/mm2 K4
const SOAK = 6;                    // chosen, s: the pieces' heat evens out over the whole sheet in about this time. In steel it takes minutes; a small part on
                                   // a bench warms through all the same, and the current has to come down for it, so the game does it within the seam
const COLOUR_LESS = 0.6;           // chosen: the colours leave out this share of that evened-out warmth, or the whole sheet would turn blue
const BOIL_FROM = 2400, BOIL = 0.05; // chosen: above this the pool's face loses heat fast (evaporation), which caps it
const H_SOLID = CV * (T_SOLID - AMBIENT), H_LIQUID = H_SOLID + CV * (T_LIQUID - T_SOLID) + LATENT;
// Explicit conduction keeps its sign only while this is under 1 (tested): the largest share of its heat a cell can hand on in a STEP.
export const CONDUCT_LIMIT = STEP * ALPHA * (1 + STIR) * (4 / (DX * DX) + 1 / (LAYER * LAYER));

// ---- arc ----
const AMPS = Object.freeze([60, 120]); // chosen: the slider's bottom and its travel; about 1 A per 0.001 in of sheet (textbook) sits a little above a quarter of the way up. Never shown
const VOLTS = Object.freeze([8.5, 0.8]); // textbook: an argon arc of 2 to 3 mm runs near 10 to 11 V, longer arcs a little more
const EFFICIENCY = 0.72;           // textbook: share of a TIG arc's power that goes into the work, 0.65 to 0.8
export const ARC_GAP = 2.4;        // textbook: the tungsten about its own diameter off the work; the automatic arc length
const SPOT = Object.freeze([0.75, 0.24]); // chosen: the arc's Gaussian radius, 1.33 mm at ARC_GAP, wider as the arc is drawn out
const CURRENT_LAG = 0.08;          // chosen: how fast the machine follows the slider

// ---- the hand ----
export const PACE = 3;             // chosen: the pace at which the default current makes a right pool, mm/s (24 s for the seam)
export const REACH_Y = 6;          // chosen: how far the torch can leave the joint
const HAND_LAG = 0.07, HAND_LAG_Y = 0.13; // chosen: swallows a thumb's trembling, more of it across the seam
const GUIDE = 1.2;                 // chosen, mm: a resting hand finds the joint: a small miss across it counts for less than half, a big one nearly in full
const HAND_SPEED = 45;             // chosen: the fastest the torch can be carried, mm/s
const LIFT_GRACE = 0.60;           // chosen: a finger may leave the glass this long (to take a new grip) before the arc goes out
export const DEFAULT_CURRENT = 0.6;  // chosen: where the slider stands when the play opens; right for the first seconds at PACE

// ---- rod ----
export const DAB = 12.5;           // chosen: metal in one tap, mm3 (nearly 3 mm of a 2.4 mm rod); right about every 0.75 s at PACE
const DAB_TIME = 0.1;              // chosen: a dab goes in over this time
const SOON = 0.3, SOON_SHARE = 0.3; // chosen: a tap this soon after the last one (a nervous double click) gives only this share of a dab, and no new coin
export const HOLD_AFTER = 0.28;    // chosen: a press longer than this feeds on, a shorter one is a dab
export const HOLD_RATE = 23;       // chosen: mm3/s while held: a third more than PACE needs, so a rod held for good heaps the bead up
const HOLD_RIPPLE = 0.3;           // chosen: a rod that stays in makes fine ripples this often, s
const HEAT_IN = 0.6 * (CV * (T_LIQUID - AMBIENT) + LATENT); // J a mm3 of rod takes from the pool (chosen: the arc has warmed the rod's end for the other 0.4)
const COLD_POOL = 2.8;             // chosen: a pool narrower than this does not take the rod
const ROD_WAIT = 0.3;              // chosen: a dab that is a little early waits this long for the pool, then sticks as a lump
const STRIKE_WAIT = 1.6;           // chosen: after the arc has been struck again it waits this long, while the pool forms
const LUMP_LONG = 2.5;             // chosen: length of such a lump along the seam, mm

// ---- the ring: where the next coin belongs ----
// The picture shows it on the seam. Its place says where the torch belongs, its size how wide the pool should be (GOOD_WIDTH), and it lights when both are right: tap now.
export const PITCH = 2.25;         // chosen, mm: from one coin to the next (PACE times a tap about every 3/4 s)
export const RING_FROM = 2;        // chosen, mm: the first one, on the tack
const RING_NEAR = 0.85, RING_REACH = 1.7; // chosen, mm: the torch this near is just right; this near still counts
const RING_REST = 0.3;             // chosen, s: at least this long between two coins
const RING_WIDTH = Object.freeze([3.7, 5.9]); // chosen, mm: a pool this wide takes a coin that counts
export const ROW_FULL = 24;        // chosen: a row of this many coins without a slip earns all of its points

// ---- what makes a joint, and what spoils it ----
const WET = 0.9;                   // chosen: melted width at which a station counts as pool
export const PEN_MIN = 0.45;       // chosen: both edges melted this share of the thickness down, or the pieces are not joined
export const FILL_MIN = 1.2;       // chosen: metal needed to close the gap, mm2 of cross-section
export const GOOD_WIDTH = Object.freeze([4.0, 5.4]); // chosen: the pool's width that a player should hold, mm
export const GOOD_HEIGHT = Object.freeze([0.15, 1.85]); // chosen: the crown's height over the sheet that passes, mm
const WIDE = 6.2;                  // chosen: a bead wider than this is called wide and flat
const SAG_FROM = 3.5, SAG_FULL = 0.8; // chosen: root melted wider than this (mm) hangs, by its surface tension; this much more and it falls in one to three seconds, sooner in warm metal
const WARN = 0.3;                  // chosen: hanging this far is worth a warning
const SAG_FAST = 0.8;              // chosen: but never quicker than this share a second, so "Less current" comes about a second before
const HOLE_THROUGH = 0.75;         // chosen: share of the arc lost through a hole
const LIFTS = 0.9;                 // chosen, mm: the hand lifts by itself over a high coin, up to this much; over a real heap, or while the rod is held in, the tungsten still touches
const TOUCH = 0.5;                 // chosen: metal that stands this close to the tungsten, on the average, touches it when it swells
const DIP_OUT = 0.55, DIRTY = 3.5; // chosen: the arc is out this long after a touch, and restless this long
const LEVEL = 0.25, LEVEL_PASSES = 5; // chosen: the pool levels itself in about 0.2 s, so slow dabs show as steps and quick ones run together

// ---- the run ----
export const EASY_S = 5;           // chosen: at first the rod waits for the pool, the tungsten keeps clear by itself and a hot root holds;
const KIND = 0.34, KIND_FROM = 4.9, KIND_FULL = 1.3, KIND_LONG = 34; // chosen for play: a pool wider than this (mm) takes up to this share less of the heat, so a slow hand has time to turn the current down; it fades out over the first half of the seam
const EASY_OUT = 5;                // over this many seconds more the root comes to its full rate
const TACK_WARM = 420;             // chosen: the tack at the start was made just now, so the first pool comes quickly
const END_ZONE = 2.2, END_FILL = 1; // chosen: at the last tack the current runs down by itself over this time, and the run is over
const COOL_S = 1.2;                // chosen: then the last metal sets
export const MAX_S = 60; const IDLE_S = 10, READY_S = 120; // chosen: a run ends anyway after this long; with the arc out this long; untouched this long

// Faults of a station, as bits.
export const FAULT = Object.freeze({ COLD: 1, SIDE: 2, BARE: 4, HOLE: 8, UNDERCUT: 16, WIDE: 32, TALL: 64, LUMP: 128, DIP: 256 });

// What the metal beside a weld looks like, by the hottest it has been: linear multiples of the bare steel's colour. Straw, bronze, purple, blue
// and grey are the site's own drawing of them (OXIDE in project-model-tour-steering-20261221.js); bare, pale blue and the last grey are ours. The temperatures are the textbook's oven colours (straw 225, brown 265,
// purple 280, blue 300, pale blue 330, grey above 370), moved up for a few seconds of heat instead of minutes (weld.md); approximate.
// Spread wider over the heat than an oven would show them, so that they lie as soft broad bands beside the bead, as in the steering tour's weld, and not as a thin line round it: chosen for the look.
export const TINT = Object.freeze([[260, [1, 1, 1]], [380, [0.97, 0.91, 0.77]], [510, [0.93, 0.79, 0.55]], [620, [0.80, 0.62, 0.50]], [700, [0.64, 0.56, 0.68]], [800, [0.53, 0.65, 0.90]],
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
const SOFT = Object.freeze([0.3, 250]); // chosen: cold metal around the pool holds it up; warmed by this many °C it holds it up badly
const T_TOP = new Float64Array(NX * NY), T_ROOT = new Float64Array(NX * NY), F_TOP = new Float64Array(NX * NY), F_ROOT = new Float64Array(NX * NY);
const FLOW = new Float64Array(NX * NY), FLOW_ROOT = new Float64Array(NX * NY);
// One STEP of conduction in both layers and between them, and of loss to the air. `bridge[i]` (0 to 1) is how well column i's two pieces are
// connected at the joint. `plain` (tests only): no melting, no stirring, no loss, so the result can be held against the textbook's solution.
export function conduct(top, root, bridge, plain = false) {
  const n = NX * NY, stir = plain ? 0 : STIR / 2, along = STEP * K / (DX * DX), down = STEP * K / (LAYER * LAYER);
  for (let c = 0; c < n; c++) {
    if (plain) { T_TOP[c] = top[c] / CV; T_ROOT[c] = root[c] / CV; F_TOP[c] = 0; F_ROOT[c] = 0; }
    else { T_TOP[c] = temperatureOf(top[c]); T_ROOT[c] = temperatureOf(root[c]); F_TOP[c] = meltedOf(top[c]); F_ROOT[c] = meltedOf(root[c]); }
  }
  for (let pass = 0; pass < 2; pass++) {
    const T = pass ? T_ROOT : T_TOP, F = pass ? F_ROOT : F_TOP, out = pass ? FLOW_ROOT : FLOW;
    out.fill(0);
    for (let i = 0; i < NX; i++) {
      const row = i * NY;
      for (let j = 0; j < NY; j++) {
        const c = row + j;
        if (i + 1 < NX) { const d = c + NY, q = along * (1 + stir * (F[c] + F[d])) * (T[c] - T[d]); out[c] -= q; out[d] += q; }
        if (j + 1 < NY) {
          const q = STEP * K * (1 + stir * (F[c] + F[c + 1])) * (T[c] - T[c + 1]) / ((DY[j] + DY[j + 1]) / 2) * (j === NS - 1 ? bridge[i] : 1);
          out[c] -= q / DY[j]; out[c + 1] += q / DY[j + 1];
        }
      }
    }
  }
  for (let c = 0; c < n; c++) {
    const q = down * (1 + stir * (F_TOP[c] + F_ROOT[c])) * (T_TOP[c] - T_ROOT[c]);
    let a = FLOW[c] - q, b = FLOW_ROOT[c] + q;
    if (!plain) {
      a -= airLoss(T_TOP[c]); b -= airLoss(T_ROOT[c]);
    }
    top[c] = plain ? top[c] + a : Math.max(0, top[c] + a);
    root[c] = plain ? root[c] + b : Math.max(0, root[c] + b);
  }
}
// The whole sheet drifts towards its own mean; no heat is made or lost by it.
export function soak(top, root) {
  let sum = 0;
  for (let c = 0; c < NX * NY; c++) sum += (top[c] + root[c]) * DY[c % NY];
  const mean = sum / (2 * NX * 2 * HALF), k = STEP / SOAK;
  for (let c = 0; c < NX * NY; c++) { top[c] += (mean - top[c]) * k; root[c] += (mean - root[c]) * k; }
  return mean;
}
const COLD4 = (AMBIENT + 273) ** 4;
function airLoss(t) {
  if (t < AMBIENT + 0.01) return 0;
  const k = t + 273, square = k * k;
  return STEP / LAYER * (LOSS * (t - AMBIENT) + RADIATE * (square * square - COLD4) + (t > BOIL_FROM ? BOIL * (t - BOIL_FROM) : 0));
}
const WX = new Float64Array(NX), WY = new Float64Array(NY);
// Lays `joules` on the face under a Gaussian spot; what falls past the pieces' ends, or through a hole, is lost. `open` marks columns with a hole.
export function heatSpot(top, joules, x, y, spot, open = null) {
  for (let j = 0; j < NY; j++) { const d = PLATE_Y[j] - y; WY[j] = Math.exp(-d * d / (2 * spot * spot)); }
  const scale = joules / (2 * Math.PI * spot * spot) / LAYER;
  const from = Math.max(0, Math.floor(x + MARGIN - 4 * spot)), to = Math.min(NX - 1, Math.ceil(x + MARGIN + 4 * spot));
  for (let i = from; i <= to; i++) {
    const d = PLATE_X[i] - x, w = Math.exp(-d * d / (2 * spot * spot)) * scale * (open && open[i] ? 1 - HOLE_THROUGH * open[i] : 1);
    if (w <= 0) continue;
    for (let j = 0, c = i * NY; j < NY; j++, c++) top[c] += w * WY[j];
  }
}
export const arcWatts = (current, gap = ARC_GAP) => (AMPS[0] + AMPS[1] * current) * (VOLTS[0] + VOLTS[1] * gap) * EFFICIENCY;
const spotOf = (gap) => SPOT[0] + SPOT[1] * gap;

// ---- the state ----
export function create({ seed = 1, options = {} } = {}) {
  const s = {
    seed: number(seed, 1) >>> 0, rng: (Math.imul(number(seed, 1) >>> 0, 2654435761) ^ 0x9e3779b9) >>> 0,
    tick: 0,
    phase: 'ready',              // ready, weld, cool, done
    t: 0,                        // time since the arc was first struck
    off: 0,                      // how long the arc has been out
    cue: 'strike', cueFor: 0, cueNext: 'strike', cueSure: 0, // what a teacher would say now (CUES), and for how long
    good: 0, best: 0,            // how long all three have been right together, now and at most, s
    score: 0,                    // what the seam laid so far is worth; result(s).score adds the rest
    events: [],                  // what happened in this very step, for sounds and reactions (EVENTS); read it after every step
    firstGood: -1,               // when the first 4 mm between the tacks had set, joined and clean
    ended: -1,                   // since when the torch is at the last tack
    torch: { x: 2, was: 2, y: 0, vx: 0, gap: ARC_GAP, auto: true, held: false, lifted: 9, on: false, burn: 0, current: number(options.current, DEFAULT_CURRENT), power: 0, out: 0, dirty: 0, jitter: 0, dips: 0 },
    rod: { down: false, fresh: false, held: 0, pending: 0, waited: 0, debt: 0, feeding: 0, dabs: 0, lumps: 0, used: 0, since: 9, rhythm: 0.75, x: 2, phase: 0 },
    pool: { on: false, width: 0, a: 0, b: 0, root: 0, front: 0, back: 0, length: 0, depth: 0, height: 0, sag: 0, hot: 0, joined: false },
    // the ring: its place, whether it is lit, how many coins lie in a row now and at most, how many in all, and how good the last one was (2 just right, 1 good, 0 not)
    ring: { x: RING_FROM, lit: false, row: 0, best: 0, coins: 0, grade: 0 },
    // one number per station along the seam
    height: zeros(STATIONS),     // the crown over the sheet's face, mm; under 0 it is sunken
    width: zeros(STATIONS),      // the bead's width, mm
    mid: zeros(STATIONS),        // where its middle is, y in mm
    metal: zeros(STATIONS),      // filler laid there, mm2 of cross-section
    ripple: zeros(STATIONS),     // the place in the count of ripples: a crest at each whole number
    rough: zeros(STATIONS),      // how high the ripples stand, mm
    penA: zeros(STATIONS), penB: zeros(STATIONS), // how deep each edge has melted, 0 to 1 of the thickness
    fused: zeros(STATIONS),      // 1 where one piece of metal joins both
    liquid: zeros(STATIONS),     // 1 while it is pool
    lump: zeros(STATIONS),       // cold filler lying on it, mm2
    undercut: zeros(STATIONS),   // groove beside the bead, 0 to 1
    sag: zeros(STATIONS),        // 0 to 1: how near it is to falling through
    hole: zeros(STATIONS),       // 1 where it fell through
    now: zeros(STATIONS, AMBIENT), peakA: zeros(STATIONS, AMBIENT), peakB: zeros(STATIONS, AMBIENT), // °C: at the joint now; the hottest it has been beside the bead, 3.5 mm out on either piece
    pass: zeros(STATIONS),       // pace of the torch when it went by, mm/s
    seen: zeros(STATIONS),       // 1 once it has been pool
    fault: zeros(STATIONS),      // FAULT bits
    // the sheet: NX x NY cells, along the seam first, across it within (PLATE_X, PLATE_Y)
    plate: { top: zeros(NX * NY), root: zeros(NX * NY), peak: zeros(NX * NY, AMBIENT) },
    end: null,
  };
  for (let i = 0; i < STATIONS; i++) {
    const x = STATION_X[i], from = Math.min(x, SEAM - x);
    if (from > TACK) continue;
    // a tack: a short bead, a little lower towards its open end
    const u = clamp((TACK - from) / 1.2), shape = Math.sqrt(u * (2 - u));
    s.width[i] = 2.6 + 2.6 * shape; s.metal[i] = GAP * THICK + 0.667 * s.width[i] * 0.4 * shape;
    s.penA[i] = 0.9; s.penB[i] = 0.9; s.fused[i] = 1; s.seen[i] = 1; s.rough[i] = 0.05; s.ripple[i] = x / 1.6; s.height[i] = crownOf(s, i);
  }
  // the first tack was made a moment ago and is still warm; both tacks have their colours
  for (let i = 0; i < NX; i++) for (let j = 0; j < NY; j++) {
    const c = i * NY + j, x = PLATE_X[i], y = PLATE_Y[j], d0 = Math.hypot(x - 2.5, y), d1 = Math.hypot(x - SEAM + 2.5, y);
    const warm = TACK_WARM * Math.exp(-((d0 / 7) ** 2));
    s.plate.top[c] = CV * warm; s.plate.root[c] = CV * warm;
    s.plate.peak[c] = Math.max(AMBIENT, warm, 1500 * Math.exp(-Math.max(0, Math.min(d0, d1) - 2.2) / 3));
  }
  s.rod.phase = PHASE_0;
  return s;
}
// The crown over the sheet from the metal laid: first the gap is filled as deep as it is melted, the rest stands over it as a flat arch (two thirds
// of width times height).
function crownOf(s, i) {
  const deep = Math.min(1, Math.max(s.penA[i], s.penB[i]) + 0.1), w = Math.max(2.2, s.width[i]);
  return clamp((s.metal[i] - GAP * THICK * deep) / (0.667 * w), -THICK, 4.5);
}
const lumpHeight = (area) => (area > 0 ? Math.sqrt(area * 1.3) : 0);

// ---- a step ----
// What can happen in a step. Each comes as { type, x } with x in mm along the seam; 'streak' also has `count`.
export const EVENTS = Object.freeze({
  strike: 'the arc is struck', out: 'the arc goes out, by hand, by a touch or at the end', dab: 'a tap of the rod melts in: `grade` 2 just right in the ring, 1 good, 0 beside it; `row` coins without a slip', lump: 'the rod sticks as a cold lump',
  touch: 'the tungsten touches the metal', warn: 'the root begins to hang: a hole is on its way', hole: 'it falls through at a new place',
  first: 'the first good 4 mm are there', streak: 'all three right for another STREAK seconds, `count` times in a row', end: 'the last tack is reached', done: 'the run is over',
});
export const STREAK = 3;           // chosen, s
const tell = (s, type, x, more) => { s.events.push({ type, x, ...more }); };
const BRIDGE = new Float64Array(NX), OPEN = new Float64Array(NX), A = new Float64Array(NX), B = new Float64Array(NX), ROOT = new Float64Array(NX),
  EA = new Float64Array(NX), EB = new Float64Array(NX), EDGE = new Float64Array(NX), MID = new Float64Array(NX), WEIGHT = new Float64Array(STATIONS);
const stationAt = (x) => clamp(Math.round(x / STATION - 0.5), 0, STATIONS - 1);
export function step(s, input) {
  const from = input && typeof input === 'object' ? input : {}, burning = s.torch.on;
  s.tick++;
  if (s.events.length) s.events = [];
  if (s.phase === 'ready' && s.tick * STEP > READY_S) finish(s);
  if (s.phase === 'ready' || s.phase === 'weld') moveTorch(s, from);
  else { s.torch.on = false; s.torch.power = 0; s.rod.feeding = 0; }
  if (s.phase === 'ready' && s.torch.on) s.phase = 'weld';
  if (s.phase === 'weld') s.t += STEP;

  heat(s);
  readPool(s);
  warmth(s);
  if (s.phase === 'weld') feed(s, from); else s.rod.feeding = 0;
  if (s.phase !== 'done') lay(s);
  if (s.phase === 'weld') { touch(s); ringOf(s); teach(s); endOf(s); }
  else if (s.phase === 'cool') { s.off += STEP; if (s.off > COOL_S && !s.liquid.includes(1) || s.off > 4 * COOL_S) finish(s); }
  if (s.torch.on !== burning) tell(s, s.torch.on ? 'strike' : 'out', s.torch.x);
}
function moveTorch(s, from) {
  const h = s.torch, x = clamp(number(from.x, h.x), -MARGIN / 2, SEAM + MARGIN / 2), y = clamp(number(from.y, h.y), -REACH_Y, REACH_Y);
  const line = y * Math.abs(y) / (Math.abs(y) + GUIDE), reach = HAND_SPEED * STEP, dx = clamp((x - h.x) * (STEP / (HAND_LAG + STEP)), -reach, reach), dy = clamp((line - h.y) * (STEP / (HAND_LAG_Y + STEP)), -reach, reach);
  h.x += dx; h.y += dy; h.vx += (dx / STEP - h.vx) * (STEP / 0.3);
  h.current = clamp(number(from.current, h.current));
  h.held = !!from.arc;
  h.lifted = h.held ? 0 : h.lifted + STEP;
  h.out = Math.max(0, h.out - STEP); h.dirty = Math.max(0, h.dirty - STEP);
  h.auto = !(typeof from.gap === 'number' && Number.isFinite(from.gap));
  const under = surfaceAt(s, h.x);
  // the automatic arc length: a steady hand at one height over the sheet; in the easy seconds, and after a touch, it keeps clear of the metal
  const wanted = h.auto ? Math.max(ARC_GAP, s.t < EASY_S || s.ended >= 0 || h.dirty > 0 ? under + 1.5 : s.rod.held > HOLD_AFTER ? 0 : Math.min(under + 0.8, ARC_GAP + LIFTS)) : clamp(from.gap, 0.2, 10);
  h.gap += (wanted - h.gap) * (wanted > h.gap ? 0.35 : 0.04);
  const burning = (h.held || (s.phase === 'weld' && h.lifted < LIFT_GRACE)) && h.out <= 0 && h.current > 0.02 && h.gap < 8;
  h.on = burning;
  h.burn = burning ? h.burn + STEP : 0;
  const slope = s.ended >= 0 ? clamp(1 - (s.t - s.ended) / END_FILL) : 1;
  let target = burning ? (0.3 + 0.7 * slope) * arcWatts(h.current, h.gap) : 0;
  if (burning && s.pool.on) target *= 1 - KIND * clamp(1.2 - h.x / KIND_LONG) * clamp((s.pool.width - KIND_FROM) / KIND_FULL);
  h.power += (target - h.power) * (burning ? STEP / (CURRENT_LAG + STEP) : 1);
  h.jitter = h.dirty > 0 ? h.jitter * 0.9 + (random(s) - 0.5) * 0.5 : 0;
}
// The metal under the tungsten: the pool's height around it (one dab's swell is rounded off by the arc's push), and any lump.
function surfaceAt(s, x) {
  const here = stationAt(x), lo = Math.max(0, here - 6), hi = Math.min(STATIONS - 1, here + 6);
  let sum = 0;
  for (let i = lo; i <= hi; i++) if (!s.hole[i] && s.height[i] > 0) sum += s.height[i];
  return sum / (hi - lo + 1) + lumpHeight(s.lump[here]);
}

function heat(s) {
  const { top, root, peak } = s.plate, per = DX / STATION;
  for (let i = 0; i < NX; i++) {
    let joined = 0, open = 0;
    const first = Math.round((i * DX - MARGIN) / STATION);
    for (let k = 0; k < per; k++) {
      const j = first + k;
      if (j < 0 || j >= STATIONS) continue;
      if (s.hole[j]) open += 1 / per; else if (s.fused[j]) joined += 1 / per; else if (s.metal[j] > 0.6) joined += 0.35 / per;
    }
    BRIDGE[i] = Math.max(0.03, joined); OPEN[i] = open; // (0.03, chosen: two edges that only touch)
  }
  const h = s.torch;
  if (h.power > 0) heatSpot(top, h.power * STEP, h.x, h.y + h.jitter, spotOf(h.gap) * (h.dirty > 0 ? 1.2 : 1), OPEN);
  // the rod's cold metal is melted by the pool: its heat comes out of the pool's face within about 0.3 s
  if (s.rod.debt > 0) {
    let melted = 0;
    const lo = Math.max(0, Math.floor(s.rod.x + MARGIN - 4)), hi = Math.min(NX - 1, Math.ceil(s.rod.x + MARGIN + 4));
    for (let c = lo * NY; c < (hi + 1) * NY; c++) melted += meltedOf(top[c]) * DY[c % NY] * DX * LAYER;
    if (melted > 1) {
      const take = Math.min(s.rod.debt, s.rod.debt * STEP / 0.12 + 0.2, melted * 1.2), each = take / melted;
      for (let c = lo * NY; c < (hi + 1) * NY; c++) top[c] -= each * meltedOf(top[c]);
      s.rod.debt -= take;
    } else s.rod.debt *= 1 - STEP / 0.3;
  }
  conduct(top, root, BRIDGE);
  const even = soak(top, root) / CV; // the sheet's own mean, °C over the room
  const less = COLOUR_LESS * even;
  for (let c = 0; c < NX * NY; c++) { const t = temperatureOf(top[c]) - less; if (t > peak[c]) peak[c] = t; }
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
function readPool(s) {
  const { top, root } = s.plate, p = s.pool;
  for (let i = 0; i < NX; i++) {
    const row = i * NY;
    ROOT[i] = meltedReach(root, row + NS - 1, -1) + meltedReach(root, row + NS, 1);
    const a = A[i] = meltedReach(top, row + NS - 1, -1), aFrom = inner, b = B[i] = meltedReach(top, row + NS, 1), bFrom = inner;
    MID[i] = ((b > 0 ? bFrom + b : -aFrom) + (a > 0 ? -aFrom - a : bFrom)) / 2;
    EA[i] = (meltedOf(top[row + NS - 1]) + meltedOf(root[row + NS - 1])) / 2;
    EB[i] = (meltedOf(top[row + NS]) + meltedOf(root[row + NS])) / 2;
    EDGE[i] = (temperatureOf(top[row + NS - 1]) + temperatureOf(top[row + NS])) / 2;
  }
  let at = clamp(Math.round(s.torch.x + MARGIN - 0.5), 0, NX - 1);
  for (const k of [at - 1, at + 1, at - 2]) if (k >= 0 && k < NX && A[k] + B[k] > A[at] + B[at]) at = k;
  p.on = A[at] + B[at] > 0.3;
  p.width = 0; p.a = 0; p.b = 0; p.root = 0; p.front = s.torch.x; p.back = s.torch.x; p.length = 0;
  if (p.on) {
    let lo = at, hi = at;
    while (lo > 0 && A[lo - 1] + B[lo - 1] > 0.15) lo--;
    while (hi < NX - 1 && A[hi + 1] + B[hi + 1] > 0.15) hi++;
    for (let i = lo; i <= hi; i++) {
      const w = A[i] + B[i];
      if (w > p.width) { p.width = w; p.a = A[i]; p.b = B[i]; }
      if (ROOT[i] > p.root) p.root = ROOT[i];
      const share = Math.min(1, w / 1.5);
      p.length += share;
    }
    p.front = PLATE_X[hi] - 0.5 + Math.min(1, (A[hi] + B[hi]) / 1.5); p.back = p.front - p.length;
    p.depth = Math.min(1, 0.5 * Math.min(1, p.width / 2.5) + 0.5 * Math.min(1, p.root / 2));
  } else p.depth = 0;
}

function feed(s, from) {
  const r = s.rod, p = s.pool, down = from.rod === true || number(from.rod, 0) > 0.5;
  r.since += STEP;
  // (while the arc is out after a touch the hand keeps the rod back)
  if (s.torch.out > 0) { r.down = down; r.pending = 0; r.waited = 0; return; }
  if (down && !r.down) { const soon = r.dabs > 0 && r.since < SOON; r.pending = Math.min(r.pending + (soon ? SOON_SHARE : 1) * DAB, 2 * DAB); r.held = 0; r.fresh = r.fresh || !soon; }
  if (down) { r.held += STEP; if (r.held > HOLD_AFTER) r.pending += HOLD_RATE * STEP; }
  r.down = down; r.feeding = 0;
  if (r.pending <= 0) return;
  // the rod goes in at the pool's leading edge
  const lead = p.on ? clamp(p.front - 1.2, s.torch.x - 1.5, s.torch.x + 2) : s.torch.x + 1;
  r.x = clamp(lead, 0.5, SEAM - 0.5);
  if (p.on && p.width >= COLD_POOL && s.torch.on) {
    const give = Math.min(r.pending, Math.max(DAB / DAB_TIME, r.pending / DAB_TIME) * STEP);
    let sum = 0;
    const here = stationAt(r.x), lo = Math.max(0, here - 10), hi = Math.min(STATIONS - 1, here + 8);
    for (let i = lo; i <= hi; i++) { const d = STATION_X[i] - r.x; sum += WEIGHT[i] = s.liquid[i] && !s.hole[i] ? Math.exp(-d * d / 5.8) : 0; }
    if (sum > 1.5) {
      for (let i = lo; i <= hi; i++) s.metal[i] += give / STATION * WEIGHT[i] / sum;
      if (r.fresh || r.since > HOLD_RIPPLE && r.held > HOLD_AFTER) markDab(s);
      r.pending -= give; r.debt += give * HEAT_IN; r.feeding = 1; r.used += give; r.waited = 0;
      if (r.pending < 1e-6) r.pending = 0;
      return;
    }
  }
  r.waited += STEP;
  if (s.t < EASY_S || s.torch.burn < STRIKE_WAIT) { r.pending = Math.min(r.pending, DAB); return; }
  if (r.waited > ROD_WAIT) { // no pool to take it: it freezes on where it touched
    const here = stationAt(r.x), n = Math.round(LUMP_LONG / STATION), give = Math.min(r.pending, DAB);
    for (let k = 0; k < n; k++) { const i = here - (n >> 1) + k; if (i >= 0 && i < STATIONS) s.lump[i] += give / LUMP_LONG; }
    r.pending = 0; r.waited = 0; r.fresh = false; r.lumps++; tell(s, 'lump', r.x); r.used += give;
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
  if (r.fresh) { r.dabs++; coin(s); tell(s, 'dab', r.x, { grade: s.ring.grade, row: s.ring.row }); }
  r.phase = n + 1; r.since = 0; r.fresh = false;
}

// A coin is laid: how well it sat in the ring; the ring goes on to the next place.
function coin(s) {
  const g = s.ring, off = Math.abs(s.torch.x - g.x), w = s.pool.width;
  g.grade = off <= RING_NEAR && w >= GOOD_WIDTH[0] && w <= GOOD_WIDTH[1] ? 2 : off <= RING_REACH && w >= RING_WIDTH[0] && w <= RING_WIDTH[1] ? 1 : 0;
  g.row = g.grade ? g.row + 1 : 0; g.best = Math.max(g.best, g.row); g.coins++;
  g.x = Math.min(SEAM, (g.grade ? g.x : s.torch.x) + PITCH); g.lit = false; // (from ring to ring, or a hand that stops a little short every time would pile the coins up)
}
function ringOf(s) {
  const g = s.ring, h = s.torch, w = s.pool.width;
  if (s.hole[stationAt(g.x)]) { let i = stationAt(g.x); while (i < STATIONS - 1 && s.hole[i]) i++; g.x = Math.min(SEAM, STATION_X[i] + 1.2); g.row = 0; } // (nothing can be laid on a hole: on past it)
  if (h.x > g.x + RING_REACH) { g.x = Math.min(SEAM, h.x + 0.5); g.row = 0; } // (left behind: it comes along, the row is over)
  if (h.out > 0) g.row = 0;
  g.lit = h.on && s.pool.on && s.ended < 0 && Math.abs(h.x - g.x) <= RING_REACH && w >= RING_WIDTH[0] && w <= RING_WIDTH[1] && s.rod.since > RING_REST && s.rod.pending <= 0;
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
function lay(s) {
  const r = s.rod;
  for (let i = 0; i < STATIONS; i++) {
    const at = STATION_X[i] + MARGIN - 0.5, c = Math.min(NX - 2, Math.floor(at)), u = at - c, v = 1 - u;
    const a = A[c] * v + A[c + 1] * u, b = B[c] * v + B[c + 1] * u, w = a + b, root = ROOT[c] * v + ROOT[c + 1] * u;
    const was = s.liquid[i];
    if (!was && w < WET) { if (s.sag[i] > 0 && !s.hole[i]) s.sag[i] = Math.max(0, s.sag[i] - STEP); continue; }
    if (s.hole[i]) { s.liquid[i] = 0; continue; }
    const wet = w > (was ? 0.7 * WET : WET);
    if (wet) {
      s.liquid[i] = 1; s.seen[i] = 1;
      if (w > s.width[i]) { s.width[i] = w; }
      const wc = (A[c] + B[c]) * v, wd = (A[c + 1] + B[c + 1]) * u;
      if (w > 0.85 * s.width[i]) s.mid[i] += ((MID[c] * wc + MID[c + 1] * wd) / (wc + wd) - s.mid[i]) * 0.25; // (its middle is where it was widest)
      const ea = EA[c] * v + EA[c + 1] * u, eb = EB[c] * v + EB[c + 1] * u;
      if (ea > s.penA[i]) s.penA[i] = ea;
      if (eb > s.penB[i]) s.penB[i] = eb;
      if (s.lump[i] > 0 && w > COLD_POOL) { const melt = Math.min(s.lump[i], 10 * STEP); s.lump[i] -= melt; s.metal[i] += melt; r.debt += melt * STATION * HEAT_IN; }
      // the root hangs when it is melted too wide, and falls when it has hung too long
      const soft = SOFT[0] + (temperatureOf(s.plate.top[c * NY]) - AMBIENT) / SOFT[1], over = (root - SAG_FROM) / SAG_FULL;
      s.sag[i] = clamp(s.sag[i] + STEP * (over > 0 ? Math.min(SAG_FAST, (0.15 + over) * soft) * (0.15 + 0.85 * clamp((s.t - EASY_S) / EASY_OUT)) : -0.8));
      if (s.sag[i] >= 1) { if (!s.hole[i - 1] && !s.hole[i + 1]) tell(s, 'hole', STATION_X[i]); s.hole[i] = 1; s.liquid[i] = 0; s.fused[i] = 0; s.height[i] = -THICK; s.metal[i] = 0; continue; }
      s.fused[i] = joins(s, i);
    } else if (was) set(s, i);
  }
  // the pace at which the arc went by, whether it melted anything or not
  if (s.torch.on) for (let i = stationAt(s.torch.was), to = stationAt(s.torch.x); ; i += i < to ? 1 : -1) { s.pass[i] = Math.max(0.01, Math.abs(s.torch.vx)); if (i === to) break; }
  s.torch.was = s.torch.x;
  // the pool levels itself
  for (let pass = 0; pass < LEVEL_PASSES; pass++) for (let i = 0; i + 1 < STATIONS; i++) if (s.liquid[i] && s.liquid[i + 1]) {
    const q = LEVEL * (s.metal[i] - s.metal[i + 1]); s.metal[i] -= q; s.metal[i + 1] += q;
  }
  for (let i = 0; i < STATIONS; i++) if (s.liquid[i]) s.height[i] = crownOf(s, i);
  const sagged = s.pool.sag;
  s.pool.sag = 0;
  for (let i = 0; i < STATIONS; i++) if (s.liquid[i] && s.sag[i] > s.pool.sag) s.pool.sag = s.sag[i];
  if (sagged <= WARN && s.pool.sag > WARN) tell(s, 'warn', s.torch.x);
  const here = stationAt(s.torch.x), behind = stationAt(s.torch.x - 2.5);
  s.pool.height += (s.height[behind] - s.pool.height) * (STEP / 0.3);
  s.pool.joined = s.pool.on && s.fused[here] === 1;
  s.pool.hot = clamp((s.pool.width - GOOD_WIDTH[0]) / (GOOD_WIDTH[1] - GOOD_WIDTH[0]), -1, 2);
}
const joins = (s, i) => (Math.min(s.penA[i], s.penB[i]) >= PEN_MIN && s.metal[i] >= FILL_MIN ? 1 : 0);
// A station sets: whether it joins now that the pool has levelled, its ripple, and what is wrong with it.
function set(s, i) {
  const r = s.rod;
  s.liquid[i] = 0;
  s.fused[i] = joins(s, i);
  s.height[i] = crownOf(s, i);
  s.ripple[i] = r.phase + Math.min(0.96, r.since / Math.max(0.3, r.rhythm));
  s.rough[i] = clamp(0.03 + 0.14 * Math.min(1, r.rhythm / 1.1) * (r.since < 2 ? 1 : 0.3), 0.02, 0.2);
  judge(s, i);
}
function judge(s, i) {
  let f = s.fault[i] & FAULT.DIP;
  const a = s.penA[i] >= PEN_MIN, b = s.penB[i] >= PEN_MIN, h = s.height[i], w = s.width[i];
  if (s.hole[i]) { s.fault[i] = f | FAULT.HOLE; return; }
  if (!a && !b) f |= Math.abs(s.mid[i]) > 1.4 ? FAULT.SIDE : FAULT.COLD; else if (!a || !b) f |= FAULT.SIDE;
  if (a && b && s.metal[i] < FILL_MIN) f |= FAULT.BARE;
  s.undercut[i] = clamp((w - 4.4) / 1.6) * clamp((0.4 - h) / 0.7);
  if (s.undercut[i] > 0.3) f |= FAULT.UNDERCUT;
  if (w > WIDE) f |= FAULT.WIDE;
  if (h > GOOD_HEIGHT[1]) f |= FAULT.TALL;
  if (s.lump[i] > 0.4) f |= FAULT.LUMP;
  s.fault[i] = f;
}

function touch(s) {
  const h = s.torch;
  if (!h.on || surfaceAt(s, h.x) < h.gap - TOUCH || (h.auto && (s.t < EASY_S || s.ended >= 0))) return;
  tell(s, 'touch', h.x);
  h.dips++; h.out = DIP_OUT; h.dirty = DIP_OUT + DIRTY; h.on = false; h.power = 0;
  const here = stationAt(h.x);
  for (let i = Math.max(0, here - 1); i <= Math.min(STATIONS - 1, here + 1); i++) s.fault[i] |= FAULT.DIP;
}

// What a teacher standing beside would say, held for a moment so that it can be read. The words are the frame's; these are only the codes.
export const CUES = Object.freeze({
  strike: 'Strike the arc at the tack', wait: 'Wait for the pool', go: 'Move along the seam', good: 'Good. Keep it there',
  cold: 'More current', hot: 'Less current', feed: 'Feed the rod', heap: 'Less rod', side: 'Back to the joint', fast: 'Slower', slow: 'Move on',
  touch: 'The tip touched the metal', hole: 'Move on, past the hole', end: 'Fill the end',
});
const CUE_SURE = 0.25, CUE_HOLD = 0.8; // chosen, s: long enough to read two words
function teach(s) {
  const p = s.pool, h = s.torch, v = h.vx;
  const right = p.on && p.width >= GOOD_WIDTH[0] && p.width <= GOOD_WIDTH[1] && p.joined && p.height >= GOOD_HEIGHT[0] && p.height <= GOOD_HEIGHT[1] && Math.abs(h.y) < 2.2;
  const before = Math.floor(s.good / STREAK);
  s.good = right ? s.good + STEP : 0;
  s.best = Math.max(s.best, s.good);
  if (Math.floor(s.good / STREAK) > before) tell(s, 'streak', h.x, { count: before + 1 });
  s.score = Math.round(seamScore(s) + rowScore(s));
  let cue = 'good';
  if (h.out > 0) cue = 'touch';
  else if (s.ended >= 0) cue = 'end';
  else if (!h.on) cue = 'strike';
  else if (s.hole[stationAt(h.x)]) cue = 'hole';
  else if (Math.abs(h.y) > 2.4) cue = 'side';
  else if (p.width > GOOD_WIDTH[1] || p.root > SAG_FROM || p.sag > 0.2) cue = v < 0.4 * PACE && s.ring.x - h.x > 1.2 && p.width < 6 ? 'slow' : 'hot'; // (the ring has gone on and the torch stands still)
  else if (p.width < RING_WIDTH[0]) cue = s.t < 2.5 || v < 0.5 ? (h.current < 0.35 || (s.t > 5 && ['wait', 'cold'].includes(s.cue) && s.cueFor > 1.2) ? 'cold' : 'wait') : v > 1.4 * PACE ? 'fast' : 'cold';
  else if (p.height > GOOD_HEIGHT[1]) cue = 'heap';
  else if (s.metal[stationAt(h.x - 1)] < 0.6 * (GAP * THICK + 3)) cue = 'feed';
  else if (v < 0.3 * PACE && h.x < 8) cue = 'go';
  // a cue has to stand for CUE_SURE before it is given, and stays for CUE_HOLD, so that it does not flicker; a touch and a root about to fall do not wait
  s.cueFor += STEP;
  s.cueSure = cue === s.cueNext ? s.cueSure + STEP : 0;
  s.cueNext = cue;
  if (cue !== s.cue && (cue === 'touch' || (cue === 'hot' && p.sag > 0.2) || (s.cueFor > CUE_HOLD && s.cueSure > CUE_SURE))) { s.cue = cue; s.cueFor = 0; }
  if (s.firstGood < 0) {
    let run = 0;
    for (let i = Math.round(TACK / STATION), to = STATIONS - i; i < to && run < 8; i++) run = s.fused[i] && !s.liquid[i] && !s.fault[i] ? run + 1 : 0;
    if (run === 8) { s.firstGood = s.t; tell(s, 'first', h.x); }
  }
}
function endOf(s) {
  const h = s.torch;
  s.off = h.on || h.out > 0 ? 0 : s.off + STEP;
  if (s.ended < 0 && h.x > SEAM - END_ZONE && h.on) { s.ended = s.t; tell(s, 'end', h.x); }
  if ((s.ended >= 0 && (s.t - s.ended > END_FILL || s.off > LIFT_GRACE)) || s.t > MAX_S || s.off > IDLE_S) { s.phase = 'cool'; s.off = 0; h.on = false; h.power = 0; }
}

// ---- how it went ----
// The score, 0 to 10000, all of it chosen for play: 6000 for the seam (a clean joined station counts in full, a joined one with a fault 0.4), 2000 for an even
// bead, 1000 for the longest row of coins laid in the ring, 1000 for speed. The last two pull against each other, so 10000 itself is out of reach. A fast seam needs a hotter pool and quicker taps, so there is always more to get.
const SCORE = Object.freeze({ seam: 6000, flawed: 0.4, even: 2000, row: 1000, speed: 1000, slow: 27, quick: 15 });
function seamScore(s) {
  let sum = 0;
  for (let i = Math.round(TACK / STATION), to = STATIONS - i; i < to; i++) if (s.fused[i] && !s.liquid[i]) sum += s.fault[i] ? SCORE.flawed : 1;
  return SCORE.seam * sum / (STATIONS - 2 * TACK / STATION);
}
const rowScore = (s) => SCORE.row * Math.min(1, s.ring.best / ROW_FULL);
const LINES = Object.freeze({
  even: ['Even bead', 'One piece now.'],
  joined: ['Joined, a little uneven', 'Tap the rod in an even rhythm.'],
  one: ['Joined, with a hole', 'Ease the current down as the metal warms up.'],
  burned: ['Burned through', 'Ease the current down as the metal warms up.'],
  cold: ['Too cold', 'Give it more current and wait for the pool.'],
  fast: ['Too fast', 'Let the pool form on both pieces before you move on.'],
  side: ['Missed the joint', 'Keep the arc over the gap, so both edges melt.'],
  bare: ['Too little rod', 'The edges melted, but the gap needs metal. Tap the rod.'],
  hot: ['Too hot', 'Ease the current down as the metal warms up.'],
  heap: ['Too much rod', 'Fewer taps, and keep moving.'],
  lump: ['Cold lumps of rod', 'Wait for a wide pool before each tap.'],
  touch: ['The tip touched the metal', 'Less rod at a time keeps the metal clear of it.'],
  open: ['Still two pieces', 'Hold the torch down and follow the gap to its end.'],
});
function finish(s) {
  tell(s, 'done', s.torch.x);
  s.phase = 'done'; s.torch.on = false; s.torch.power = 0; s.pool.on = false;
  const first = Math.round(TACK / STATION), last = STATIONS - first, n = last - first;
  const count = { cold: 0, side: 0, bare: 0, hole: 0, undercut: 0, wide: 0, tall: 0, lump: 0, open: 0, fast: 0 };
  let fused = 0, m1 = 0, m2 = 0, w1 = 0, w2 = 0, h1 = 0, h2 = 0, laid = 0;
  for (let i = first; i < last; i++) {
    if (s.liquid[i]) set(s, i); else if (s.seen[i] || s.hole[i]) judge(s, i);
    if (!s.seen[i]) { if (s.pass[i] > 1.4 * PACE) count.fast++; else if (s.pass[i] > 0) count.cold++; else count.open++; s.fault[i] |= FAULT.COLD; if (s.lump[i] > 0.4) { s.fault[i] |= FAULT.LUMP; count.lump++; } continue; }
    const f = s.fault[i];
    const why = f & FAULT.SIDE ? 'side' : f & FAULT.COLD ? 'cold' : f & FAULT.BARE ? 'bare' : null;
    if (why) count[why !== 'side' && s.pass[i] > 1.4 * PACE ? 'fast' : why]++;
    if (f & FAULT.HOLE) count.hole++;
    if (f & FAULT.UNDERCUT) count.undercut++;
    if (f & FAULT.WIDE) count.wide++;
    if (f & FAULT.TALL) count.tall++;
    if (f & FAULT.LUMP) count.lump++;
    if (s.fused[i]) fused++;
    if (!s.hole[i]) { laid++; w1 += s.width[i]; w2 += s.width[i] ** 2; h1 += s.height[i]; h2 += s.height[i] ** 2; m1 += s.mid[i]; m2 += s.mid[i] ** 2; }
  }
  const spreadOf = (sum, squares) => (laid ? Math.sqrt(Math.max(0, squares / laid - (sum / laid) ** 2)) : 9);
  const share = fused / n, sdW = spreadOf(w1, w2), sdH = spreadOf(h1, h2), sdM = spreadOf(m1, m2);
  const spoiled = (count.lump * 1.5 + count.hole * 3 + count.undercut + 4 * s.torch.dips) / n;
  const even = laid ? clamp(1.12 - sdW / 5.5 - sdH / 1.9 - sdM / 4 - spoiled) * Math.min(1, laid / (0.8 * n)) * Math.min(1, share / 0.8) : 0;
  let word = 'even';
  if (count.hole * STATION >= 2 || share < 0.8) {
    const rest = [['burned', count.hole * 1.5], ['open', count.open], ['fast', count.fast], ['cold', count.cold], ['side', count.side], ['bare', count.bare]].sort((p, q) => q[1] - p[1])[0][0];
    word = rest === 'burned' && share >= 0.85 ? 'one' : rest;
  } else if (count.lump * STATION > 2) word = 'lump';
  else if (s.torch.dips > 1) word = 'touch';
  else if ((count.undercut + count.wide) / n > 0.25) word = 'hot';
  else if (count.tall / n > 0.3) word = 'heap';
  else if (even < 0.75) word = 'joined';
  const ok = share >= 0.8 && count.hole * STATION < 2 && count.lump * STATION <= 4 && s.torch.dips <= 2;
  const round = (v) => Math.round(v * 1000) / 1000;
  s.score = Math.round(seamScore(s) + SCORE.even * even + rowScore(s) + (ok ? SCORE.speed * clamp((SCORE.slow - s.t) / (SCORE.slow - SCORE.quick)) : 0));
  s.end = { ok, score: s.score, code: word, word: LINES[word][0], tip: LINES[word][1], fused: round(share), even: round(even), joined: share >= 0.5, dips: s.torch.dips, time: round(s.t), coins: s.ring.coins, row: s.ring.best,
    faults: Object.fromEntries(Object.entries(count).map(([k, v]) => [k, round(v / n)])) };
}
export const result = (s) => s.end;

// ---- for the drawing ----
// Per station, STATION_STRIDE numbers, ready for a data texture (4 texels of RGBA) or attributes:
// height, width, mid, ripple | rough, fused, liquid, hole | now, peakA, peakB, lump | undercut, sag, seen, fault
export const STATION_STRIDE = 16;
export function fillStations(s, out) {
  for (let i = 0, o = 0; i < STATIONS; i++, o += STATION_STRIDE) {
    out[o] = s.height[i]; out[o + 1] = s.width[i]; out[o + 2] = s.mid[i]; out[o + 3] = s.ripple[i];
    out[o + 4] = s.rough[i]; out[o + 5] = s.fused[i]; out[o + 6] = s.liquid[i]; out[o + 7] = s.hole[i];
    out[o + 8] = s.now[i]; out[o + 9] = s.peakA[i]; out[o + 10] = s.peakB[i]; out[o + 11] = s.lump[i];
    out[o + 12] = s.undercut[i]; out[o + 13] = s.sag[i]; out[o + 14] = s.seen[i]; out[o + 15] = s.fault[i];
  }
  return out;
}
// Per cell of the sheet two numbers, the temperature now and the hottest it has been (for its colour), °C; cells in the order of PLATE_X, then PLATE_Y.
export function fillPlate(s, out) {
  const { top, peak } = s.plate;
  for (let c = 0; c < NX * NY; c++) { out[2 * c] = temperatureOf(top[c]); out[2 * c + 1] = peak[c]; }
  return out;
}

// ---- the hands, and players made from them ----
// The controls and the numbers belong together: what a thumb can do sets how wide the windows above have to be.
export const PHONE = Object.freeze({
  dragMm: 0.30,        // chosen: mm along the seam per CSS px of the right thumb's drag (the seam in 240 px, one new grip on an upright phone); relative, so the thumb may start anywhere
  dragAcrossMm: 0.05,  // chosen: mm across it per px: a quarter as quick, because a thumb swings in an arc and this way only holds the line
  sliderPx: 220,       // chosen: the current slider's travel under the left thumb; it stays where it is let go
  rodPx: 88,           // chosen: the smallest side of the rod's button, above the slider
  thumbPx: 4,          // assumed, not measured: how far a steady thumb misses on glass, one sigma; the tests also play with twice as much
  react: 0.25,         // s: seeing to moving (textbook: about a quarter of a second)
});
export const DESK = Object.freeze({
  wheel: 0.05,         // chosen: current per notch of the wheel (up is more)
  keyCurrent: 0.25,    // chosen: current per second while W or S is held
  keyAlong: 3.2, keyAcross: 2.5, // chosen: mm/s while an arrow key is held; a little over PACE, for in each ring the torch rests
});
// Keys alone. An arrow key knows only on and off, and whoever lets it go to tap or to turn the current stands still over a pool that goes on heating: so a hand on the keys is helped, one on a mouse or on glass is not.
export const KEYS = Object.freeze({
  past: 1.2,           // chosen: mm/s once the torch is through the ring: a held arrow goes on, but slowly
  turn: 0.18,          // chosen: current per second while W or S is held
  beyond: 0.06,        // chosen: the same once the current is on the good side: nobody turns it from too hot to too cold in one go
  ease: 0.015,         // chosen: current per second that comes by itself toward the green range, with neither key held. A little: whoever never turns it still fails in more than every other run
  rest: 0.3,           // chosen, s: so long after a key it stays where it was put
  good: 0.08,          // half of the green range on the slider
  knows: 0.3,          // chosen, s: how soon the green range follows the pace of the hand (suits) instead of the pool's width alone, which answers late
});
// The current for a hand that goes from ring to ring at this mean pace (mm/s), here (mm). Laid through what this model needs for a pool of 4.7 mm at a steady 1.3 to 3.2 mm/s, and a little under it,
// because a torch that goes and stops drives the heat deeper (weld-core.test.mjs holds it to the model).
export const suits = (pace, x) => clamp(0.14 + 0.14 * pace - 0.0045 * (x - 10), 0.1, 0.65);
// Where the current is right at this moment, from the width of the pool: the middle of the green range beside the slider. keys: only keys play.
export function greenOf(best, s, dt, keys = false) {
  if (!s.torch.on || !s.pool.on || s.t < 2.5) return best;
  const c = s.torch.current, said = s.cue; let aim = clamp(c + 0.16 * (4.7 - s.pool.width) - (s.pool.sag > 0.15 ? 0.08 : 0), 0.15, 0.85); if (said === 'hot') aim = Math.min(aim, c - 0.12); else if (said === 'cold') aim = Math.max(aim, c + 0.12); // (the word and the mark say the same)
  best += (aim - best) * (1 - Math.exp(-dt / (said === 'hot' || said === 'cold' ? 0.25 : 0.6)));
  if (keys) best += (suits(clamp((s.torch.x - RING_FROM) / Math.max(1, s.t - 1.5), 0.8, 3.2), s.torch.x) - best) * (1 - Math.exp(-dt / KEYS.knows));
  return best;
}
// One step of a hand on the keys. hand: { x, y, current, to, rests }, changed in place; keys: along, across, turn, each -1, 0 or 1; best: greenOf().
// A press of the arrow takes the torch to the ring that lies ahead (to), also when the key is let go before; there it comes to rest. Held, it goes on.
export function byKeys(hand, s, { along = 0, across = 0, turn = 0, best = DEFAULT_CURRENT }) {
  const off = s.ring.x - hand.x, on = s.torch.on, want = best - hand.current;
  if (along) { hand.to = along > 0 && on && off <= PITCH + 0.05 ? s.ring.x : 0; hand.x = clamp(hand.x + along * (along > 0 && off < -0.2 ? KEYS.past : DESK.keyAlong) * STEP, 0, SEAM); }
  else if (on && hand.to > hand.x) hand.x += Math.min(hand.to - hand.x, DESK.keyAlong * STEP);
  if (across) hand.y = clamp(hand.y + across * DESK.keyAcross * STEP, -REACH_Y, REACH_Y);
  if (turn) { hand.rests = KEYS.rest; hand.current = clamp(hand.current + turn * (turn * want > -0.03 ? KEYS.turn : KEYS.beyond) * STEP, 0, 1); return; }
  hand.rests = Math.max(0, hand.rests - STEP); if (on && s.pool.on && s.t > 2.5 && hand.rests <= 0 && Math.abs(want) > KEYS.good) hand.current += clamp(want - Math.sign(want) * KEYS.good, -KEYS.ease * STEP, KEYS.ease * STEP);
}
const PHONE_X = PHONE.thumbPx * PHONE.dragMm, PHONE_Y = PHONE.thumbPx * PHONE.dragAcrossMm, PHONE_C = PHONE.thumbPx * 2 / PHONE.sliderPx;
// A player: what it sees is a reaction time old and a little wrong, its thumbs miss by a few px, and the left thumb has either the slider or the rod.
//   start    the slider at the start (null: left where it stands)      adjust  how much of a wrong pool width it corrects in one go, 0 never
//   look     s between two looks at the pool's width                    dead    share of the width that it lets pass
//   see      error of its eye for the width, share of it                pace    its pace over PACE; paceSpread, how unlike two of its runs are
//   drift    how much its pace wanders within a run                     wait    whether it waits for the pool at the start
//   tap      s between two taps, tapSpread their unevenness             miss    share of taps forgotten
//   heeds    s after which it does what the cue on the screen says about the current (0: does not read it)
//   shake, react  how much more than PHONE.thumbPx its thumbs miss by, and its own reaction time, where it is not the usual one
//   mind     whether it holds the rod back from a small pool or a heap  wander  mm that it strays across the seam
export const PLAYERS = Object.freeze({
  good: Object.freeze({ start: 0.6, adjust: 0.7, look: 0.6, dead: 0.04, see: 0.03, pace: 1, paceSpread: 0.04, drift: 0.08, wait: true, tap: 0.75, tapSpread: 0.08, miss: 0, mind: 1, wander: 0.6, heeds: 0 }),
  middling: Object.freeze({ start: null, adjust: 0.5, look: 1.4, dead: 0.1, see: 0.08, pace: 1, paceSpread: 0.14, drift: 0.2, wait: true, tap: 0.8, tapSpread: 0.22, miss: 0.1, mind: 0.6, wander: 1.2, heeds: 0 }),
  poor: Object.freeze({ start: null, adjust: 0, look: 3, dead: 0.3, see: 0.2, pace: 1.35, paceSpread: 0.4, drift: 0.45, wait: false, tap: 1.3, tapSpread: 0.5, miss: 0.35, mind: 0, wander: 2.6, heeds: 0 }),
  visitor: Object.freeze({ start: null, adjust: 0, look: 3, dead: 0.3, see: 0.2, pace: 1.05, paceSpread: 0.25, drift: 0.25, wait: true, tap: 0.85, tapSpread: 0.3, miss: 0.1, mind: 0.3, wander: 1.3, heeds: 1.2 }),
});
const WIDTH_AIM = 4.7; // the pool a good player holds, mm
export function player(profile) {
  const p = { ...PLAYERS.middling, ...profile };
  let me = null;
  const fresh = (s) => ({ seed: s.seed, tick: -1, rng: (Math.imul(s.seed + 77, 2246822519) ^ 0x51ed270b) >>> 0, seen: [], x: s.torch.x, y: 0, yAim: 0, yNext: 0, c: clamp(p.start ?? s.torch.current), cAim: null, cEnd: 0,
    look: 1, pace: 0, drift: 0, tap: 1.1, tapEnd: -1, said: 0, since: 0, go: -1, shakeX: 0, shakeY: 0 });
  const shake = p.shake ?? 1;
  const next = () => random(me), spread = () => (next() + next() + next() - 1.5) / 0.5; // one sigma is 1
  return (s) => {
    if (!me || me.seed !== s.seed || s.tick <= me.tick) { me = fresh(s); me.pace = PACE * p.pace * Math.max(0.35, 1 + p.paceSpread * spread()); me.c = clamp(me.c + (p.start === null ? 0 : PHONE_C * spread())); }
    me.tick = s.tick;
    const t = s.t, late = Math.round((p.react ?? PHONE.react) / STEP);
    me.seen.push([s.pool.width * (1 + p.see * spread() * 0.5), s.pool.height, s.torch.x, s.pool.sag]);
    if (me.seen.length > late) me.seen.shift();
    const [width, height, x, sag] = me.seen[0];
    // the torch: a pace that wanders, a line across the seam that is corrected when it is seen to be off
    if (me.go < 0 && (p.wait ? width > 4 : t > 0.3)) me.go = t;
    me.drift += (-me.drift * 0.8 + p.drift * 1.3 * spread() * Math.sqrt(1 / STEP)) * STEP;
    let v = me.go < 0 ? 0 : me.pace * Math.max(0.1, 1 + me.drift);
    if (p.mind > 0.5 && width < 3.6 && t > 1.5) v *= 1 - 0.45 * p.mind;
    me.x = Math.min(SEAM + 1, me.x + v * STEP);
    if (t > me.yNext) { me.yNext = t + 0.5 + 0.5 * next(); me.yAim = p.wander * spread(); }
    me.y += (me.yAim - me.y) * STEP / 0.35;
    if (s.tick % 5 === 0) { me.shakeX = PHONE_X * 0.35 * shake * spread(); me.shakeY = PHONE_Y * 0.35 * shake * spread(); }
    // the left thumb: now and then the slider, otherwise the rod
    if (p.adjust > 0 && me.cAim === null && t > me.look && x > 3) {
      me.look = t + p.look * (0.8 + 0.4 * next());
      const wrong = (WIDTH_AIM - width) / WIDTH_AIM - (sag > 0.15 ? 0.12 : 0);
      if (Math.abs(wrong) > p.dead) { me.cAim = clamp(me.c + clamp(p.adjust * wrong, -0.14, 0.14) + PHONE_C * shake * spread() * 0.7, 0.05, 1); me.cEnd = t + 0.35; }
    }
    if (p.heeds > 0 && me.cAim === null) {
      const said = s.cue === 'hot' ? -1 : s.cue === 'cold' ? 1 : 0;
      if (said !== me.said) { me.said = said; me.since = t; }
      if (said && t - me.since > p.heeds) { me.cAim = clamp(me.c + said * 0.09 + PHONE_C * spread(), 0.05, 1); me.cEnd = t + 0.4; me.since = t; }
    }
    if (me.cAim !== null) { me.c += (me.cAim - me.c) * STEP / 0.09; if (t > me.cEnd) me.cAim = null; }
    let rod = t < me.tapEnd;
    if (!rod && t > me.tap && me.cAim === null && t > 1) {
      const wrong = p.mind > next() && (width < 3.5 || height > 1.5);
      if (!wrong) { if (next() >= p.miss) { rod = true; me.tapEnd = t + 0.08; } me.tap = t + p.tap * Math.max(0.35, 1 + p.tapSpread * spread()); }
      else me.tap = t + 0.15;
    }
    return { x: me.x + me.shakeX, y: clamp(me.y + me.shakeY, -REACH_Y, REACH_Y), current: me.c, arc: true, rod };
  };
}
// skill 0 poor, 0.5 middling, 1 good, mixed in between.
export function bot(skill = 1) {
  const k = clamp(number(skill, 1)), [a, b, u] = k < 0.5 ? [PLAYERS.poor, PLAYERS.middling, k * 2] : [PLAYERS.middling, PLAYERS.good, k * 2 - 1];
  const mixed = {};
  for (const key of Object.keys(a)) mixed[key] = typeof a[key] === 'number' && typeof b[key] === 'number' ? a[key] + (b[key] - a[key]) * u : u < 0.5 ? a[key] : b[key];
  return player(mixed);
}
