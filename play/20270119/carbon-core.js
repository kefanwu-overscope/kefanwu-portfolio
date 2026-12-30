// Laying up a carbon seat shell by hand against the clock: the rules only. No picture, no page, no clock, no chance of its own (one seed).
// A game: nothing in it is measured, and none of its numbers is the resin's, the seat's or the project's. The model, where each number comes from and what a scene
// reads: tools/studio-play-20270119/carbon.md. Tests: tools/play-tests/carbon-core.test.mjs.
//
// Places are millimetres on the cloth laid out flat, as in the project's own seat model: x across from the centre line, v along the spine from the front edge
// (tools/carbon-seat-20261223/surface.py calls them u and v; every twill of that model has them as its weave coordinates). Resin is a height in millimetres.

export const KEY = 'carbonSeat';
export const STEP = 1 / 60; // s. Chosen: one step for one picture at 60 a second.

// ---- the grid ----
export const GRID = Object.freeze({ cell: 12, columns: 84, rows: 84, x0: -504, v0: -60 }); // mm; the lower left corner. Chosen: 12 mm is a tenth of the brush.
// Which cells lie on the seat, right half, first and last cell from the centre line. Published: the shell's trimmed outline in the project's seat model, windows filled
// (they are cut after the cure). Printed by tools/studio-play-20270119/carbon-outline.py.
const ROWS = [[], [], [], [], [], [[0, 3]], [[0, 3], [15, 15]], [[0, 3], [14, 18]], [[0, 3], [14, 21]], [[0, 3], [13, 23]], [[0, 4], [12, 25]], [[0, 25]], [[0, 26]], [[0, 25]], [[0, 25]],
  [[0, 25]], [[0, 24]], [[0, 23]], [[0, 23]], [[0, 22]], [[0, 22]], [[0, 22]], [[0, 21]], [[0, 21]], [[0, 21]], [[0, 20]], [[0, 20]], [[0, 19]], [[0, 18]], [[0, 17]], [[0, 17]], [[0, 17]],
  [[0, 18]], [[0, 19]], [[0, 19]], [[0, 20]], [[0, 21]], [[0, 21]], [[0, 21]], [[0, 21]], [[0, 21]], [[0, 21]], [[0, 21]], [[0, 20]], [[0, 20]], [[0, 19]], [[0, 19]], [[0, 18]], [[0, 18]],
  [[0, 18]], [[0, 17]], [[0, 17]], [[0, 17]], [[0, 16]], [[0, 16]], [[0, 16]], [[0, 17]], [[0, 17]], [[0, 18]], [[0, 19]], [[0, 23]], [[0, 28]], [[0, 30]], [[0, 32]], [[0, 33]], [[0, 34]],
  [[0, 34]], [[0, 35]], [[0, 36]], [[0, 36]], [[0, 36]], [[0, 36]], [[0, 36]], [[0, 35]], [[0, 33]], [[0, 31]], [[0, 28]], [[0, 26]], [[0, 23]], [[0, 13], [15, 20]], [[0, 5], [16, 17]], [[0, 5]], [], []];
const SKIRT = 5; // cells: so far past the outline the cloth is painted too, without counting. Chosen; the model's cloth hangs 35 to 150 mm over.

// ---- the numbers of the game ----
export const CLOTHS = 2;             // cloths in one run. Chosen: the shell has 20 main plies; a run shows the way of working, not the count.
export const RESINS = Object.freeze({ slow: 60, fast: 35 }); // s from the first touch until the resin has set, the two one chooses from. Chosen with two scripted hands (tools/play-tests/carbon-players.mjs): somebody new to it ends the slow one with about 6 to 15 s left, a practised hand the fast one with 2 to 8. No pot life of any resin.
export const SETS_AT = RESINS.slow;
export const TACKY_AT = 0.42;        // age at which the resin is no longer wet but tacky; at 1 it is hard. The three words are the game's, chosen (so early that all but the very quickest still brush when it turns); no gel time of any resin.
export const SETTING = 0.8;          // age at which the resin is called near its end (one event, for a sound or a change of the pot). Chosen.
export const THICKENS = 0.8;         // how steeply: thickness = (1 - age)^-this, 1 when mixed, without end when set. Form: the Castro-Macosko gel law (textbook) with conversion running evenly with the clock; exponent chosen.
export const CLOTH_TAKES = 0.167;    // mm of resin that fills one cloth. 200 g/m2 twill (published, case-study-supplements.js, carbonSeat), carbon 1800 kg/m3 and 40 % fibre by volume for a hand layup (textbook): 0.2 / 1800 x 0.6 / 0.4.
export const WET_AT = 0.85;          // share of that at which a cell counts as wet through. Chosen.
export const FILM_WETS = 0.045;      // mm of film at which bare mould counts as wet. Chosen.
export const PUDDLE_AT = 0.30;       // mm of film that stands as a puddle. Chosen: a brush held still with a full load makes one, a moving one does not.
export const BRUSH_REACH = 80;       // mm from its middle to where the brush ends. Chosen for a thumb: about 100 px wide on a 390 px phone. (The model's brush is 50 mm wide.)
export const BRUSH_LEAVES = 0.36;    // mm of film that a full brush leaves where it stays; less as it empties. Chosen.
export const BRUSH_GIVES = 0.12;      // s: how fast it gives it, fresh resin. Chosen: one stroke at 700 mm/s wets, a second one is for the rest.
export const BRUSH_HOLDS = 380;      // cell-millimetres of resin in a full brush, about 36 ml. Chosen: nearly half the mould for one dip.
export const DIPS_IN = 0.35;         // s in the pot for a full brush. Chosen.
export const CARRIES_LESS = 0.35;    // full load goes with thickness^-this. Chosen.
export const SPREADS_WORSE = 0.6;    // and its giving slows with thickness^this. Chosen.
export const SOAKS = 4;            // 1/s, fresh resin into cloth from a good film; goes with 1/thickness (Darcy, textbook); the rate is chosen: about a quarter of a second behind the brush.
export const FROM_BELOW = 0.5;       // share of a cloth that fills by itself from the resin it lies on; the rest of that resin comes through only under the brush or the bag. Pressing drives the air out (hand layup practice); the share is chosen, so that the cloth lies gray first and the brush turns it dark.
export const SHARES = 4;             // 1/s, resin from a wet layer to a drier one touching it. Same law, chosen rate.
export const WICKS = 1.2;            // 1/s, along the cloth between neighbouring cells: closes hairline gaps by itself. Same law, chosen rate.
export const LEVELS = 5;             // 1/s, a thick film flowing out; goes with film^3 / thickness (thin-film levelling, textbook); rate chosen.
export const FOLD = 0.25;            // past the bend the sides turn away from the eye and the brush reaches on round them: there a step on the cloth counts a quarter. Read off the published seat surface.
export const ROLL = 480;             // mm from its place to where a cloth hangs from the roll behind the shoulders: so far it is pulled. Chosen: about 300 px on a phone.
export const SNAP = Object.freeze({ cloth: 120, patch: 100 }); // mm: let go this near and the piece takes its place. Chosen: 80 and 65 px on a phone; a finger that goes from the table up to the seat ends about 80 mm short.
export const ENOUGH = 0.8;           // share from which the next step may be taken early (a risk). Chosen.
export const DONE = 0.91;            // share at which it comes by itself. Chosen: nobody has to hunt for the last cell.
export const DONE_MOLD = 0.88;       // the same for the film on the bare mould, the first thing anybody does: a gap there still fills through the cloth. Chosen.
export const SOUND = 0.9;            // share of the seat that has to be wet through under the bag. Chosen.
export const LOWERS_IN = 0.8;        // s for a piece let go to lie down. Chosen.
const HELD = 0.4;                    // of SNAP: so far past its place the roll lets a cloth go. Chosen.
export const PALM_REACH = 45;        // mm: how far behind a wrinkle the hand already pushes it. Chosen.
export const BAG_PULL = 640;         // mm of pulling, in one go or several, until the bag is over the work. Chosen.
export const VACUUM_IN = 1.2;        // s for the bag to draw down; the clock has stopped by then. Chosen.
export const SQUEEZE = 3;            // how much faster resin moves under the bag. Chosen.

export const PRESSES = 55;           // mm of stroking over a hollow, either way, that takes two thirds of its height. Chosen.
// Where the cloth spans a hollow instead of lying in it (bridging): the deepest hollows of the seat's back, under the two shoulder wings. Read off the published surface
// (tools/carbon-seat-20261223/surface.py, bend(): 1 / 80 mm there). One of them on a cloth put down well, both on one put down crooked: chosen.
export const HOLLOW = Object.freeze({ x: 184, v: 552, long: 74, high: 0.85 });
// Points, all chosen: a piece down (more, the truer it lay), a wrinkle or hollow pressed out, a brushed step by the hundredth, the bag on, each second left; and what each fault left takes away.
export const POINTS = Object.freeze({ cloth: 200, patch: 100, flat: 50, wet: 300, sealed: 500, second: 50, fault: 150, dry: 40, set: 0.5 });

// One patch on each side of the pan, from offcuts. Shape: one of the pieces in the project's tour (project-model-tour-carbon-patches-20261224.js, PATCHES[3]), a mirror image
// on the other side. Two of them, left and right, is the game's; the tour lays one across the middle.
export const PATCH = Object.freeze({ x: 100, v: 172, outline: Object.freeze([[-84, -70], [70, -76], [94, 60], [-72, 74]]) });

// What to do now, in at most a line. The site writes "mold".
export const SAY = Object.freeze({
  resin: 'Brush resin over the whole mold.', dip: 'The brush is empty. Dip it in the pot.', cloth: 'Drag the cloth onto the mold and let go.', smooth: 'Smooth the wrinkles from the middle outward.',
  wet: 'Brush until the gray cloth is dark and glossy.', patch: 'Drag a patch onto the hip.', patches: 'Brush both patches dark.', bag: 'Pull the vacuum bag over the seat.', vacuum: 'The bag draws down.',
});

// ---- the seat's cells, once for all runs ----
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => u * u * (3 - 2 * u);
const bend = (v) => mix(178, 236, smooth(clamp((v - 640) / 60, 0, 1))); // mm from the centre line to where the side turns away: at the hips and waist, and at the shoulders
export const seen = (x, v) => { const a = Math.abs(x), b = bend(v); return a <= b ? x : Math.sign(x) * (b + (a - b) * FOLD); };
export const unseen = (x, v) => { const a = Math.abs(x), b = bend(v); return a <= b ? x : Math.sign(x) * (b + (a - b) / FOLD); };

export const CELLS = (() => {
  const { cell, columns, rows, x0, v0 } = GRID, half = columns / 2, on = new Uint8Array(columns * rows);
  ROWS.forEach((spans, j) => spans.forEach(([a, b]) => { for (let k = a; k <= b; k++) on[j * columns + half + k] = on[j * columns + half - 1 - k] = 1; }));
  const near = new Int32Array(columns * rows).fill(-1), at = [], reach = (SKIRT + 0.5) ** 2;
  for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) {
    let best = on[j * columns + i] ? 0 : Infinity;
    for (let b = -SKIRT; b <= SKIRT && best; b++) for (let a = -SKIRT; a <= SKIRT; a++) if (j + b >= 0 && j + b < rows && i + a >= 0 && i + a < columns && on[(j + b) * columns + i + a]) best = Math.min(best, a * a + b * b);
    if (best <= reach) { near[j * columns + i] = at.length; at.push(j * columns + i); }
  }
  const count = at.length, x = new Float64Array(count), v = new Float64Array(count), from = new Float64Array(count), scored = new Uint8Array(count), right = new Int32Array(count).fill(-1), up = new Int32Array(count).fill(-1);
  at.forEach((box, c) => {
    const i = box % columns, j = Math.floor(box / columns);
    x[c] = x0 + (i + 0.5) * cell; v[c] = v0 + (j + 0.5) * cell; from[c] = seen(x[c], v[c]); scored[c] = on[box];
    if (i + 1 < columns) right[c] = near[box + 1]; if (j + 1 < rows) up[c] = near[box + columns];
  });
  const edge = new Float64Array(rows); for (let c = 0; c < count; c++) if (scored[c]) { const j = Math.floor(at[c] / columns); edge[j] = Math.max(edge[j], from[c] + cell / 2); }
  return Object.freeze({ count, on: scored.reduce((n, s) => n + s, 0), box: Int32Array.from(at), of: near, x, v, seen: from, scored, right, up, edge });
})();
const N = CELLS.count, edgeAt = (v) => CELLS.edge[clamp(Math.floor((v - GRID.v0) / GRID.cell), 5, 81)];

// ---- chance: mulberry32, its number kept in the state ----
const chance = (s) => { s.rng = (s.rng + 0x6d2b79f5) >>> 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const zeros = () => Array.from({ length: N }, () => 0);

function planOf(cloths) {
  const plan = [{ kind: 'resin' }];
  for (let k = 1; k <= cloths; k++) {
    plan.push({ kind: 'cloth', cloth: k }, { kind: 'smooth', cloth: k }, { kind: 'wet', cloth: k });
    if (k < cloths) plan.push({ kind: 'patch', cloth: k, side: -1 }, { kind: 'patch', cloth: k, side: 1 }, { kind: 'patches', cloth: k });
  }
  plan.push({ kind: 'bag' }); return plan;
}

// `options`: { cloths, setsAt }.
export function create({ seed = 1, options = {} } = {}) {
  const cloths = clamp(Math.round(Number(options.cloths) || CLOTHS), 1, 4), setsAt = Number(options.setsAt) > 0 ? Number(options.setsAt) : SETS_AT;
  const s = {
    key: KEY, seed: seed >>> 0, rng: seed >>> 0, cloths, setsAt,
    tick: 0, started: false, over: false, time: 0, left: setsAt,             // s; `time` runs from the first touch and stands still once the bag is on
    pot: { age: 0, thickness: 1 },                                            // age 0 just mixed to 1 set; the pot's colour goes with `age`
    plan: planOf(cloths), at: 0, share: 0, ready: false,                      // the step, how much of it is done, whether the next may be taken early
    hand: { x: POT.x, v: POT.v, down: false, free: true },                    // over the pot; x as seen; free: false from a change of step until the hand has been lifted
    brush: { load: 1, carries: 1, wet: false },                               // load against a fresh full brush, the most it carries now, whether it touches
    sheet: null,                                                              // the piece on its way: { kind, side, x, v (from its place, as seen), turn (rad), held, lowered 0..1 }
    offcuts: [],                                                              // the patches where they lie at first, one for each hip: { side, x, v, turn }
    wrinkles: [],                                                             // { x, v, dx, dv (outward), long, high 0..1 }, as seen
    bag: { pull: 0, on: false, vacuum: 0 },
    layers: [],                                                               // from the mould up: { kind: 'cloth' | 'patches', x, v, turn, pieces, covers (null: all), resin }
    film: zeros(), under: zeros(),                                            // mm on top; mm between the top layer and what it lies on
    brushed: 0, dips: 0, puddles: 0, sticks: false, warned: false, why: null,
    points: 0, score: 0,                                                      // what the finished steps gave; with what this one has given so far
    events: [], told: 0,                                                      // the last eight things that happened: { n, kind }; `told` counts them
  };
  s.offcuts = [-1, 1].map((side) => ({ side, x: side * mix(165, 195, chance(s)), v: mix(-150, -120, chance(s)), turn: (chance(s) < 0.5 ? -1 : 1) * mix(0.25, 0.6, chance(s)) }));
  return s;
}
const tell = (s, kind) => { s.events.push({ n: ++s.told, kind }); if (s.events.length > 8) s.events.shift(); };
export const resinOf = (s) => (s.pot.age >= 1 ? 'hard' : s.pot.age >= TACKY_AT ? 'tacky' : 'wet'); // what it is now, in one word
export const stepOf = (s) => s.plan[Math.min(s.at, s.plan.length - 1)];
export const toolOf = (s) => ({ resin: 'brush', wet: 'brush', patches: 'brush', cloth: 'cloth', patch: 'patch', smooth: 'palm', bag: 'bag' })[stepOf(s).kind];
export const line = (s) => { const kind = stepOf(s).kind; return kind === 'bag' && s.bag.on ? SAY.vacuum : toolOf(s) === 'brush' && s.brush.load < 0.05 ? SAY.dip : SAY[kind]; };

// ---- the next step ----
function enter(s) {
  if (toolOf(s) === 'brush') s.points += Math.round(POINTS.wet * s.share);
  s.at++; s.share = 0; s.ready = false; s.hand.free = false; s.brush.wet = false;
  const step = stepOf(s);
  if (step.kind === 'cloth') s.sheet = { kind: 'cloth', side: 0, x: (chance(s) < 0.5 ? -1 : 1) * mix(70, 130, chance(s)), v: mix(ROLL - 25, ROLL + 25, chance(s)), turn: (chance(s) < 0.5 ? -1 : 1) * mix(0.1, 0.2, chance(s)), held: false, let: false, lowered: 0 };
  else if (step.kind === 'patch') s.sheet = { kind: 'patch', ...s.offcuts.find((one) => one.side === step.side), held: false, let: false, lowered: 0 };
  else if (toolOf(s) === 'brush') s.brush.load = s.brush.carries; // (it stood in the pot while the hands were busy)
  tell(s, 'next');
}

// ---- a piece of cloth: carried, let go, lying ----
function carry(s, input, dx, dv) {
  const p = s.sheet;
  if (p.let) { p.lowered = Math.min(1, p.lowered + STEP / LOWERS_IN); if (p.lowered === 1) lay(s); return; }
  const held = input.down && s.hand.free, near = SNAP[p.kind];
  if (held && s.hand.down) { p.x = clamp(p.x + dx, -420, 420); p.v = clamp(p.v + dv, p.kind === 'cloth' ? -HELD * near : -420, ROLL + 60); } // (a cloth hangs on its roll, and the roll holds it back: who pulls right through to the front has it a little crooked, not lost)
  if (held) { // near its place it turns itself true, the nearer the sooner; `turn` of the input turns it by hand
    const off = Math.hypot(p.x, p.v); p.turn = clamp(p.turn + input.turn, -1, 1); p.turn *= 1 - clamp(1 - off / (2.2 * near), 0, 1) * STEP / 0.2;
  } else if (p.held) { // let go
    if (Math.hypot(p.x, p.v) <= near) { p.let = true; tell(s, 'placed'); } else tell(s, 'missed'); // (missed: it hangs where it is, to be taken again)
  }
  p.held = held;
}

function lay(s) {
  const p = s.sheet, off = Math.hypot(p.x, p.v) / SNAP[p.kind], piece = { side: p.side, x: 0.2 * p.x, v: 0.2 * p.v, turn: 0.5 * p.turn }; s.sheet = null; // (most of the error is forgiven)
  if (p.kind === 'cloth') {
    for (let c = 0; c < N; c++) { s.under[c] += s.film[c]; s.film[c] = 0; }
    s.layers.push({ kind: 'cloth', x: piece.x, v: piece.v, turn: piece.turn, pieces: null, covers: null, resin: zeros() });
    const crooked = clamp(0.5 * off + 2.4 * Math.abs(p.turn), 0, 1), count = 2 + Math.round(2 * crooked) + (s.puddles > 0.04 ? 1 : 0), slots = [130, 300, 470, 630, 790, 215]; // the worse it was put down, the more wrinkles; on puddles one more
    let side = chance(s) < 0.5 ? -1 : 1; s.wrinkles = [];
    for (let k = 0; k < count; k++, side = -side) {
      const v = slots.splice(Math.floor(chance(s) * slots.length), 1)[0] + mix(-20, 20, chance(s)), lean = mix(-0.35, 0.35, chance(s));
      s.wrinkles.push({ x: side * mix(45, 85, chance(s)), v, dx: side * Math.cos(lean), dv: Math.sin(lean), long: mix(85, 120, chance(s)), high: mix(0.8, 1, chance(s)), hollow: false });
    }
    for (let k = 0; k < (crooked > 0.5 ? 2 : 1); k++, side = -side) s.wrinkles.push({ x: side * HOLLOW.x, v: HOLLOW.v + mix(-12, 12, chance(s)), dx: side, dv: 0, long: HOLLOW.long, high: HOLLOW.high, hollow: true });
    s.points += Math.round(POINTS.cloth * (1 - 0.7 * crooked));
  } else {
    s.points += Math.round(POINTS.patch * (1 - 0.7 * clamp(0.5 * off + Math.abs(p.turn), 0, 1)));
    let layer = s.layers.at(-1); if (layer.kind !== 'patches') { layer = { kind: 'patches', x: 0, v: 0, turn: 0, pieces: [], covers: zeros(), resin: zeros() }; s.layers.push(layer); }
    layer.pieces.push(piece);
    for (let c = 0; c < N; c++) if (!layer.covers[c] && onPatch(piece, CELLS.x[c], CELLS.v[c])) { layer.covers[c] = 1; s.under[c] += s.film[c]; s.film[c] = 0; }
  }
  tell(s, 'laid'); enter(s);
}
// Where a patch's corners are on the cloth, and whether a place is under it.
export const patchCorners = (piece) => PATCH.outline.map(([a, b]) => { const x = piece.side * a, c = Math.cos(piece.turn), d = Math.sin(piece.turn); return [piece.side * PATCH.x + piece.x + x * c - b * d, PATCH.v + piece.v + x * d + b * c]; });
function onPatch(piece, x, v) {
  let hit = false; const p = patchCorners(piece);
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > v) !== (p[j][1] > v) && x < ((p[j][0] - p[i][0]) * (v - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) hit = !hit;
  return hit;
}

// ---- wrinkles: a ridge pushed outward goes with the hand, sinks, and is gone at the edge ----
const LIFT = new Float64Array(N); let lifted = false; // how far the cloth stands off at each cell, 0..1; worked out anew from the state each time
function lift(s) {
  if (!s.wrinkles.length) { if (lifted) LIFT.fill(0); lifted = false; return; }
  LIFT.fill(0); lifted = true;
  for (const w of s.wrinkles) for (let c = 0; c < N; c++) {
    const x = CELLS.seen[c] - w.x, v = CELLS.v[c] - w.v, across = x * w.dx + v * w.dv; if (across > 34 || across < -34) continue;
    const along = Math.abs(v * w.dx - x * w.dv) / w.long; if (along < 1) LIFT[c] = Math.min(1, LIFT[c] + w.high * (1 - (across / 34) ** 2) ** 2 * (1 - along * along));
  }
}
function push(s, x0, v0, dx, dv, grip) {
  const parts = Math.max(1, Math.ceil(Math.hypot(dx, dv) / 30)); // (a finger may jump far between two pictures)
  for (let k = 0; k < parts; k++) {
    const x = x0 + (dx * (k + 1)) / parts, v = v0 + (dv * (k + 1)) / parts;
    for (const w of s.wrinkles) {
      const ahead = (w.x - x) * w.dx + (w.v - v) * w.dv, beside = Math.abs((w.v - v) * w.dx - (w.x - x) * w.dv); if (ahead < -60 || ahead > PALM_REACH || beside > w.long + 45) continue;
      if (w.hollow) { if (Math.abs(ahead) < 70) w.high *= Math.exp((-grip * Math.hypot(dx, dv)) / parts / PRESSES); continue; } // a hollow is pressed in, whichever way the hand goes
      const out = ((dx * w.dx + dv * w.dv) / parts) * grip * (dx * w.dx + dv * w.dv > 0 ? 1 : 0.25); // back towards the middle it follows only a little
      if (out < 0 && Math.abs(w.x) < 45) continue;
      w.x += out * w.dx; w.v += out * w.dv; if (out > 0) w.high *= Math.exp(-out / 120);
    }
  }
  const before = s.wrinkles.length; s.wrinkles = s.wrinkles.filter((w) => w.high > 0.14 && (w.hollow || Math.abs(w.x) < edgeAt(w.v) - 14)); if (s.wrinkles.length < before) { s.points += POINTS.flat * (before - s.wrinkles.length); tell(s, 'flat'); }
}

// ---- the brush ----
function brush(s, x0, v0, dx, dv, sheet = s.layers.at(-1)) {
  const R2 = BRUSH_REACH * BRUSH_REACH, length = Math.hypot(dx, dv), length2 = length * length, thick = s.pot.thickness, holds = s.brush.carries * BRUSH_HOLDS;
  const touch = (STEP * 2 * BRUSH_REACH) / (2 * BRUSH_REACH + length) / (BRUSH_GIVES * thick ** SPREADS_WORSE); // (how long a cell is under it, against how long it takes)
  let load = s.brush.load * BRUSH_HOLDS, given = 0; const had = load, leaves = BRUSH_LEAVES * (0.15 + 0.85 * Math.sqrt(Math.min(1, load / holds)));
  for (let c = 0; c < N; c++) {
    let x = CELLS.seen[c] - x0, v = CELLS.v[c] - v0; if (length2 > 0) { const u = clamp((x * dx + v * dv) / length2, 0, 1); x -= u * dx; v -= u * dv; }
    const d2 = x * x + v * v; if (d2 >= R2) continue;
    const part = touch * (1 - (d2 / R2) ** 2), u = s.under[c];
    if (u > 0 && (!sheet.covers || sheet.covers[c])) { const q = Math.min(Math.max(0, CLOTH_TAKES - sheet.resin[c]), u, (part * CLOTH_TAKES) * (1 - 0.9 * LIFT[c])); sheet.resin[c] += q; s.under[c] -= q; if (sheet.resin[c] >= CLOTH_TAKES - 1e-9) { const p = 0.3 * part * s.under[c]; s.under[c] -= p; s.film[c] += p; } } // pressed through from below
    const more = ((leaves - s.film[c]) * part) / (1 + part), counts = CELLS.scored[c];
    if (more > 0) { const q = Math.min(more, load); s.film[c] += q; given += q; if (counts) load -= q; } // past the outline it costs nothing
    else if (load < holds) { const q = -0.6 * more; s.film[c] -= q; given -= q; if (counts) load += q; } // an emptier brush takes a puddle up again
  }
  s.brush.load = Math.min(load, Math.max(had, holds)) / BRUSH_HOLDS; s.brushed += given;
  if (had > 0.04 * BRUSH_HOLDS && s.brush.load <= 0.04) tell(s, 'empty');
}

// ---- the resin by itself: into the cloth, between the layers, along them ----
function flow(s, press) {
  const rate = (press * STEP) / s.pot.thickness, layers = s.layers, top = layers.length - 1, { film, under } = s;
  if (top >= 0) {
    const soak = Math.min(0.5, SOAKS * rate) * CLOTH_TAKES, share = Math.min(0.24, SHARES * rate), bleed = Math.min(0.5, 2 * rate), below = CLOTH_TAKES * (press > 1 ? 1 : FROM_BELOW);
    for (let c = 0; c < N; c++) {
      let high = -1; // the layer above the one looked at
      for (let k = top; k >= 0; k--) {
        const layer = layers[k]; if (layer.covers && !layer.covers[c]) continue;
        const r = layer.resin;
        if (high < 0) { // the top one drinks from the film on it and, where it touches, from what lies under it
          const want = CLOTH_TAKES - r[c], f = film[c], u = under[c];
          if (want > 0 && f > 0) { const q = Math.min(want, f, (soak * f) / (f + 0.03)); r[c] += q; film[c] -= q; }
          if (u > 0) { const still = below - r[c]; if (still > 0) { const q = Math.min(still, u, ((soak * u) / (u + 0.03)) * (1 - 0.9 * LIFT[c])); r[c] += q; under[c] -= q; } else if (press > 1 && r[c] >= below - 1e-9) { const q = u * bleed; under[c] -= q; film[c] += q; } } // under the bag what is left comes through
        } else {
          const a = layers[high].resin, q = a[c] < r[c] && a[c] >= below ? 0 : (a[c] - r[c]) * share * (1 - 0.9 * LIFT[c]); a[c] -= q; r[c] += q; // (upward it goes no further by itself than from a film)
          if (r[c] > CLOTH_TAKES) { film[c] += r[c] - CLOTH_TAKES; r[c] = CLOTH_TAKES; }
        }
        high = k;
      }
    }
  }
  const sheet = layers.findLast((l) => l.kind === 'cloth')?.resin, wick = Math.min(0.2, WICKS * rate), level = LEVELS * rate;
  for (const next of [CELLS.right, CELLS.up]) for (let c = 0; c < N; c++) {
    const n = next[c]; if (n < 0) continue;
    if (sheet) { const q = (sheet[c] - sheet[n]) * wick; sheet[c] -= q; sheet[n] += q; }
    const f = film[c] + film[n]; if (f > 0.1) { const h = f / 0.4, q = (film[c] - film[n]) * Math.min(0.2, level * h * h * h); film[c] -= q; film[n] += q; }
  }
}

// ---- how much is done ----
const wetAt = (s, c) => { for (const l of s.layers) if ((!l.covers || l.covers[c]) && l.resin[c] < WET_AT * CLOTH_TAKES) return false; return LIFT[c] < 0.35; }; // (under a ridge the cloth stands hollow)
function look(s) {
  const kind = stepOf(s).kind, patches = kind === 'patches' ? s.layers.at(-1).covers : null; let good = 0, all = 0, deep = 0;
  for (let c = 0; c < N; c++) {
    if (!CELLS.scored[c]) continue;
    if (s.film[c] > PUDDLE_AT) deep++;
    if (patches && !patches[c]) continue;
    all++; if (s.layers.length ? wetAt(s, c) : s.film[c] >= FILM_WETS) good++;
  }
  s.puddles = deep / CELLS.on; return all ? good / all : 0;
}
const wetShare = (s) => { let good = 0; if (s.layers.length) for (let c = 0; c < N; c++) if (CELLS.scored[c] && wetAt(s, c)) good++; return good / CELLS.on; };

// What stayed wrong with the part: per cent of the seat still dry, wrinkles and hollows (bridging) high enough to be seen in it.
export const faults = (s) => ({ dry: Math.round(100 * (1 - s.share)), wrinkles: s.wrinkles.filter((w) => !w.hollow && w.high >= 0.35).length, hollows: s.wrinkles.filter((w) => w.hollow && w.high >= 0.35).length });

// ---- one step: input = { x, v, down, dip, turn, next }, all of it optional ----
// x: how far the hand is from the centre line as the eye sees it, mm: seen(u, v) of the place (u, v) on the flat cloth, and on past the seat's edge. v: how far along the spine. down: it touches. dip: the brush is in the pot. turn: turns the piece in hand, rad in this step. next: take the next step early.
export function step(s, input) {
  if (s.over) return; work(s, input);
  s.score = s.points + (toolOf(s) === 'brush' && !s.over ? Math.round(POINTS.wet * s.share) : 0); // (counts up under the brush)
}
function work(s, input) {
  const i = input || {}, hand = s.hand, x = Number.isFinite(i.x) ? clamp(i.x, -1500, 1500) : hand.x, v = Number.isFinite(i.v) ? clamp(i.v, -1500, 2500) : hand.v;
  const down = Boolean(i.down) && !i.dip, had = hand.down, x0 = had ? hand.x : x, v0 = had ? hand.v : v, dx = x - x0, dv = v - v0;
  s.tick++; if (down || i.dip) s.started = true; if (!s.started) { hand.x = x; hand.v = v; return; }
  if (!s.bag.on) { s.time += STEP; s.left = Math.max(0, s.setsAt - s.time); s.pot.age = Math.min(1, s.time / s.setsAt); s.pot.thickness = (1 - Math.min(0.99, s.pot.age)) ** -THICKENS; s.brush.carries = s.pot.thickness ** -CARRIES_LESS; if (!s.sticks && s.pot.age >= TACKY_AT) { s.sticks = true; tell(s, 'tacky'); } if (!s.warned && s.pot.age >= SETTING) { s.warned = true; tell(s, 'setting'); } }
  if (!down) hand.free = true;
  lift(s); const free = hand.free, tool = toolOf(s), kind = stepOf(s).kind, works = down && free; s.brush.wet = false;
  if (tool === 'cloth' || tool === 'patch') carry(s, { down, turn: Number.isFinite(i.turn) ? i.turn : 0 }, dx, dv);
  else if (tool === 'palm') {
    if (works) push(s, x0, v0, dx, dv, 1);
    if (!s.wrinkles.length || i.dip || i.next) enter(s); // (whoever takes the brush first may)
  } else if (tool === 'brush') {
    if (i.dip) { if (s.brush.load < s.brush.carries) { const full = s.brush.carries; s.brush.load = Math.min(full, s.brush.load + (full * STEP) / DIPS_IN); if (s.brush.load === full) { s.dips++; tell(s, 'dip'); } } }
    else if (works) { s.brush.wet = true; brush(s, x0, v0, dx, dv); if (s.wrinkles.length) push(s, x0, v0, dx, dv, 0.5); }
  } else if (tool === 'bag' && !s.bag.on) {
    if (works && dv > 0) s.bag.pull = Math.min(1, s.bag.pull + dv / BAG_PULL);
    if (s.bag.pull === 1) { s.bag.on = true; tell(s, 'sealed'); }
  }
  hand.x = x; hand.v = v; hand.down = down;
  if (s.wrinkles.length || lifted) lift(s);
  flow(s, s.bag.on ? SQUEEZE : 1);
  s.share = look(s);
  if (s.bag.on) { s.bag.vacuum = Math.min(1, s.bag.vacuum + STEP / VACUUM_IN); if (s.bag.vacuum === 1) { s.over = true; s.why = s.share >= SOUND ? 'sealed' : 'dry'; if (s.why === 'sealed') s.points += POINTS.sealed + POINTS.second * Math.floor(s.left); const f = faults(s); s.points = Math.max(0, s.points - POINTS.fault * (f.wrinkles + f.hollows) - POINTS.dry * f.dry); tell(s, 'over'); } return; }
  if (s.time >= s.setsAt) { s.over = true; s.why = 'set'; s.points = Math.round(s.points * POINTS.set); tell(s, 'over'); return; }
  if (tool === 'brush' && kind === stepOf(s).kind) { s.ready = s.share >= ENOUGH; if (s.share >= (kind === 'resin' ? DONE_MOLD : DONE) || (i.next && s.ready)) enter(s); }
}

// ---- the end, in plain words ----
export function result(s) {
  if (!s.over) return null; lift(s);
  const percent = (u) => (u >= 1 ? 100 : Math.min(99, Math.floor(100 * u + 1e-9))), left = Math.ceil(s.left - 1e-6), down = s.layers.filter((l) => l.kind === 'cloth').length, ok = s.why === 'sealed';
  const words = ok ? `${left > 1 ? `Sealed with ${left} seconds to spare.` : 'Sealed in the last second.'} ${percent(s.share)}% of the cloth is wet through.${s.puddles > 0.05 ? ' A little too much resin in places.' : ''}`
    : s.why === 'dry' ? `Sealed, but ${Math.max(1, 100 - percent(s.share))}% of the cloth stayed dry.` : `The resin set before the bag was on. ${down === 0 ? 'No cloth was down yet.' : `${down} of ${s.cloths} cloths ${down === 1 ? 'was' : 'were'} down.`}`;
  return { ok, why: s.why, score: s.score, faults: s.layers.length ? faults(s) : { dry: 100, wrinkles: 0, hollows: 0 }, wet: wetShare(s), dry: 1 - wetShare(s), puddles: s.puddles, left: s.left, time: s.time, cloths: down, words };
}

// ---- for the picture ----
// Four bytes a cell of the whole grid, row by row from v0 up, for a texture that covers GRID: film on top (255 is 0.4 mm), wetness of the cloth there, the driest of what lies on one another (0 on the bare mould), how far a wrinkle lifts it,
// and 255 on the seat, 128 on what hangs past it, 0 elsewhere. Boxes outside carry their nearest painted neighbour's first three, so that a smoothed texture has no dark rim.
const NEAREST = (() => {
  const { columns, rows } = GRID, of = Int32Array.from(CELLS.of); let left = true;
  while (left) { left = false; const now = Int32Array.from(of); for (let j = 0; j < rows; j++) for (let i = 0; i < columns; i++) { const b = j * columns + i; if (now[b] >= 0) continue; const n = Math.max(i ? now[b - 1] : -1, i + 1 < columns ? now[b + 1] : -1, j ? now[b - columns] : -1, j + 1 < rows ? now[b + columns] : -1); if (n >= 0) of[b] = n; else left = true; } }
  return of;
})();
export function fields(s, bytes = new Uint8Array(4 * GRID.columns * GRID.rows)) {
  lift(s);
  for (let b = 0; b < NEAREST.length; b++) {
    const c = NEAREST[b], own = CELLS.of[b]; let w = s.layers.length ? 1 : 0; for (const l of s.layers) if (!l.covers || l.covers[c]) w = Math.min(w, l.resin[c] / CLOTH_TAKES);
    bytes[4 * b] = Math.min(255, Math.round(637.5 * s.film[c])); bytes[4 * b + 1] = Math.round(255 * w); bytes[4 * b + 2] = Math.round(255 * LIFT[c]); bytes[4 * b + 3] = own < 0 ? 0 : CELLS.scored[own] ? 255 : 128;
  }
  return bytes;
}
// Where most is still missing in this step, as seen, mm, or null: for a quiet mark when someone is stuck. `sees`: resin already standing on a cell counts as done.
export function driest(s, { sees = true, near = null, box = 72 } = {}) {
  if (toolOf(s) !== 'brush') return null; lift(s);
  const patches = stepOf(s).kind === 'patches' ? s.layers.at(-1).covers : null, sum = new Map();
  for (let c = 0; c < N; c++) {
    if (!CELLS.scored[c] || (patches && !patches[c])) continue; let missing;
    if (!s.layers.length) missing = s.film[c] < FILM_WETS; else { missing = !wetAt(s, c); if (missing && sees) { let short = -s.film[c]; for (const l of s.layers) if (!l.covers || l.covers[c]) short += Math.max(0, (WET_AT + 0.03) * CLOTH_TAKES - l.resin[c]); missing = short > 0 || LIFT[c] >= 0.35; } }
    if (!missing) continue; const a = Math.round(CELLS.seen[c] / box), b = Math.round(CELLS.v[c] / box), id = a * 1000 + b, e = sum.get(id) || { x: 0, v: 0, n: 0 }; e.x += CELLS.seen[c]; e.v += CELLS.v[c]; e.n++; sum.set(id, e);
  }
  let best = null, most = 0; for (const e of sum.values()) { const x = e.x / e.n, v = e.v / e.n, worth = e.n / (near ? 1 + Math.hypot(x - near.x, v - near.v) / 250 : 1); if (worth > most) { most = worth; best = { x, v, cells: e.n }; } } return best;
}

// ---- players ----
// A hand with a speed, a time to react and an aim: skill 0 a bad one, 0.5 somebody on the first or second try, 1 a practised one. `manner` overrides single habits (BOTS below).
// Where the bots' pot stands, as seen: beside the front edge. A scene may put it elsewhere; the rules only hear `dip`.
export const POT = Object.freeze({ x: 316, v: 430 });
export function bot(skill = 1, manner = {}) {
  const k = clamp(Number(skill) || 0, 0, 1), m = { speed: mix(430, 1050, k), pull: 7000, reacts: mix(0.75, 0.25, k), reads: k < 0.5 ? mix(2, 1, 2 * k) : mix(1, 0, 2 * k - 1), aims: mix(38, 9, k), lane: mix(1.75, 1.25, k), dipsAt: mix(0.04, 0.2, k), settles: mix(0.1, 0.3, k), sees: k > 0.3, smooths: true, early: false, keys: false, ...manner }; let mind = null;
  const wake = (s) => { const haste = clamp(SETS_AT / s.setsAt, 1, 1.75); mind = { haste, tick: s.tick, // (who has the fast resin hurries)
    rng: (s.seed ^ Math.round(1e4 * k) ^ 0x5bd1e995) >>> 0, x: POT.x, v: POT.v, vx: 0, vv: 0, wait: m.reacts / haste, at: -1, todo: [], known: [], down: false }; };
  const noise = (size) => size * (chance(mind) + chance(mind) + chance(mind) - 1.5); // (about a normal spread of half `size`)
  // things to do: { to: [x, v], down, dip, hold (s at the end), rough (counts as there from so far) }
  const go = (x, v, down, more = {}) => mind.todo.push({ to: [x + (more.exact ? 0 : noise(m.aims)), v + (more.exact ? 0 : noise(m.aims))], down, hold: 0, rough: down ? 30 : 45, ...more });
  const rows = () => { // the whole seat in lanes, from the top
    const lanes = Math.ceil(900 / (m.lane * BRUSH_REACH)), gap = 900 / lanes; let side = mind.x < 0 ? -1 : 1;
    for (let n = 0; n < lanes; n++, side = -side) { const v = 900 - gap * (n + 0.5), e = Math.max(edgeAt(v - 30), edgeAt(v), edgeAt(v + 30)) - 15; if (!n) go(side * e, v, false); go(side * e, v, true, { rough: 40 }); go(-side * e, v, true, { rough: 40 }); }
  };
  const plan = (s) => {
    const { kind } = stepOf(s), tool = toolOf(s);
    if (tool === 'brush') {
      if (!mind.swept) { mind.swept = true; if (kind !== 'patches') { rows(); return; } }
      const dry = driest(s, { sees: m.sees, near: mind }); if (!dry) { mind.wait = 0.1; return; }
      const w = m.smooths && s.wrinkles[0]; if (w) { go(w.x - 30 * w.dx, w.v - 30 * w.dv, false); go(w.x + 170 * w.dx, w.v + 170 * w.dv, true); return; }
      const a = Math.atan2(dry.v - mind.v, dry.x - mind.x), x = 45 * Math.cos(a), v = 45 * Math.sin(a); // over it, and back if there is much
      go(dry.x - x, dry.v - v, mind.down); go(dry.x + x, dry.v + v, true); if (dry.cells > 12) go(dry.x - x, dry.v - v, true);
    } else if (tool === 'cloth' || tool === 'patch') {
      if (!s.sheet || s.sheet.let) { mind.wait = 0.05; return; } go(mind.x, mind.v, false, { exact: true }); go(mind.x, mind.v, true, { exact: true }); go(mind.x - s.sheet.x, mind.v - s.sheet.v, true, { hold: m.settles, rough: 10 }); go(mind.x, mind.v, false, { exact: true, off: true });
    } else if (tool === 'palm') {
      if (!m.smooths) { mind.todo.push({ skip: true }); return; } const w = s.wrinkles.reduce((a, b) => (Math.hypot(a.x - mind.x, a.v - mind.v) <= Math.hypot(b.x - mind.x, b.v - mind.v) ? a : b)), far = Math.max(60, (edgeAt(w.v) + 20 - Math.abs(w.x)) / Math.abs(w.dx));
      go(w.x - 40 * w.dx, w.v - 40 * w.dv, false, { rough: 20 }); go(w.x + far * w.dx, w.v + far * w.dv, true, { rough: 20 }); go(w.x + far * w.dx, w.v + far * w.dv, false, { off: true, exact: true });
    } else { go(0, 80, false); go(0, 520, true, { rough: 25 }); go(0, 520, false, { off: true }); }
  };
  return (s) => {
    if (!mind || s.tick < mind.tick) wake(s); mind.tick = s.tick; const out = { x: mind.x, v: mind.v, down: false };
    if (s.over || s.bag.on) return out;
    if (mind.at !== s.at) { mind.at = s.at; mind.todo = []; mind.swept = false; mind.dips = false; mind.wait = (m.reacts + (mind.known.includes(stepOf(s).kind) ? 0 : m.reads)) / mind.haste; mind.known.push(stepOf(s).kind); mind.down = false; }
    if (mind.wait > 0) { mind.wait -= STEP; mind.vx = mind.vv = 0; return out; }
    if (m.early && s.ready) return { ...out, next: true };
    if (toolOf(s) === 'brush' && s.brush.load < m.dipsAt * s.brush.carries && !mind.dips) { mind.dips = true; mind.back = mind.todo; mind.todo = []; go(m.keys ? mind.x : POT.x, m.keys ? mind.v : POT.v, false, { dip: true, rough: 45, exact: m.keys }); }
    if (!mind.todo.length) { plan(s); if (!mind.todo.length) return out; }
    const job = mind.todo[0]; if (job.skip) { mind.todo.shift(); return { ...out, next: true }; } if (job.off) { mind.todo.shift(); mind.down = false; mind.wait = 0.06; return out; }
    let dx = job.to[0] - mind.x, dv = job.to[1] - mind.v; if (m.keys) { if (Math.abs(dx) > Math.max(12, mind.vx ? 0 : Math.abs(dv))) dv = 0; else if (Math.abs(dv) > 12) dx = 0; }
    const far = Math.hypot(dx, dv), speed = m.speed * mind.haste, pull = m.pull * mind.haste, fast = Math.min(job.down ? speed : 1.3 * speed, Math.sqrt(2 * pull * Math.max(0, far - 2))), change = pull * STEP;
    const ax = (far > 0 ? (dx / far) * fast : 0) - mind.vx, av = (far > 0 ? (dv / far) * fast : 0) - mind.vv, a = Math.hypot(ax, av), part = a > change ? change / a : 1; mind.vx += ax * part; mind.vv += av * part; mind.x += mind.vx * STEP; mind.v += mind.vv * STEP;
    let there = far <= job.rough; if (there && job.hold > 0) { job.hold -= STEP; there = false; }
    out.x = mind.x; out.v = mind.v; out.down = mind.down = Boolean(job.down);
    if (job.dip && there) { out.dip = true; out.down = false; if (s.brush.load >= 0.98 * s.brush.carries) { mind.dips = false; mind.todo = mind.back; const next = mind.back[0]; if (next?.down) mind.todo.unshift({ to: next.to, down: false, hold: 0, rough: 45 }); } return out; } // back to where it was going
    if (there) mind.todo.shift(); return out;
  };
}
export const BOTS = Object.freeze({
  tidy: () => bot(1),
  hasty: () => bot(0.6, { speed: 1300, reacts: 0.2, reads: 0.3, aims: 40, lane: 2.1, settles: 0, smooths: false, early: true }), // fast, crooked, takes every next step as soon as it may
  slow: () => bot(0.5, { speed: 330, reacts: 0.9 }),
});
