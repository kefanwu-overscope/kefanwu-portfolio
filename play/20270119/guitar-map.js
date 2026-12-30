// Where the strings and frets of the two guitars are: the walnut Telecaster and the education kit. Numbers only: no THREE, no DOM.
//
// FRAME. Everything is in the own coordinates of the room's published model (models/room-current, the glTF scene before the room scales and
// turns it): x runs from the bridge to the nut, y out of the front, the thick string lies at the smallest z. A world point must be taken
// through the model's worldToLocal first. `toPackage` leads on to the named package (assets/studio-motion), whose parts can be moved one by one.
// Along a string, `u` is the share of the open string from the saddles: 0 at the saddles, 1 at the nut. No length in any unit is stated.
//
// MEASURED by tools/studio-play-20270119/guitar-measure.mjs from the published files; tools/play-tests/guitar-map.test.mjs measures again and compares.
// String 0 is the thick low E, string 5 the thin high E (players count them 6 to 1).

export const STRINGS = 6, FRETS = 22;
export const NAMES = Object.freeze(['E', 'A', 'D', 'G', 'B', 'E']); // standard tuning, from the thick string
export const MIDI = Object.freeze([40, 45, 50, 55, 59, 64]);
export const share = (fret) => 2 ** (-fret / 12); // the part of the string that still swings with a finger at this fret (equal temperament)

const SPAN = 1.81356; // nut to saddles in the model's own units, the same in both
const lines = (saddle, nut) => Object.freeze(saddle.map((s, k) => Object.freeze({ saddle: Object.freeze(s), nut: Object.freeze(nut[k]) })));
export const GUITARS = Object.freeze({
  telecaster: Object.freeze({
    key: 'telecaster', saddle: -0.94147, span: SPAN,
    // [height, z] of each string's middle over the saddles and at the nut, and how thick it is drawn
    strings: lines([[0.17374, -0.0769], [0.17374, -0.04664], [0.17374, -0.0164], [0.17374, 0.01384], [0.17374, 0.04408], [0.17374, 0.07432]],
      [[0.16814, -0.04972], [0.16814, -0.03034], [0.16814, -0.01097], [0.16814, 0.00841], [0.16814, 0.02778], [0.16814, 0.04716]]),
    fretTop: 0.16577, boardTop: 0.16283, // the crown of the fret wires, the fingerboard's face
    // Each pickup under each string, as a share of the open string: the bridge pickup stands at a slant.
    pickups: Object.freeze({ bridge: Object.freeze([0.06943, 0.06415, 0.05903, 0.05385, 0.04883, 0.04358]), neck: Object.freeze([0.23838, 0.23838, 0.23838, 0.23838, 0.23838, 0.23838]) }),
    controls: Object.freeze({ lever: Object.freeze([-0.84087, 0.15067, 0.25772]), leverTip: Object.freeze([-0.85439, 0.18648, 0.25772]), leverFoot: Object.freeze([-0.82947, 0.11936, 0.25772]), volume: Object.freeze([-0.94707, 0.17, 0.25772]), tone: Object.freeze([-1.11507, 0.17, 0.25772]), knobRadius: 0.0263 }),
    toPackage: Object.freeze({ x: 0.94147, y: -0.07393, z: -0.00128 }),
    model: Object.freeze({ strings: 'Strings', frets: 'Fret wire' }),
  }),
  education: Object.freeze({
    key: 'education', saddle: -1.12488, span: SPAN,
    strings: lines([[0.16202, -0.13019], [0.16202, -0.09995], [0.16202, -0.06971], [0.16202, -0.03947], [0.16202, -0.00923], [0.16202, 0.02101]],
      [[0.15642, -0.10301], [0.15642, -0.08363], [0.15642, -0.06426], [0.15642, -0.04488], [0.15642, -0.02551], [0.15642, -0.00613]]),
    fretTop: 0.15405, boardTop: 0.15111,
    pickups: Object.freeze({ bridge: Object.freeze([0.06795, 0.06368, 0.05927, 0.05506, 0.05065, 0.04624]), neck: Object.freeze([0.23159, 0.23159, 0.23159, 0.23159, 0.23159, 0.23159]) }),
    controls: Object.freeze({ lever: Object.freeze([-0.76672, 0.14734, 0.19183]), leverTip: Object.freeze([-0.7802, 0.18315, 0.19183]), leverFoot: Object.freeze([-0.75528, 0.11603, 0.19183]), volume: Object.freeze([-0.87288, 0.1666, 0.19183]), tone: Object.freeze([-1.04088, 0.1666, 0.19183]), knobRadius: 0.0263 }),
    toPackage: Object.freeze({ x: 1.12488, y: -0.06221, z: -0.05457 }),
    model: Object.freeze({ strings: 'Strings', frets: 'Fret wire' }),
  }),
});
export const guitar = (key) => { const g = GUITARS[key]; if (!g) throw new Error(`no such guitar: ${key}`); return g; };

// ---- the model's frame and the package's ----
export const toPackage = (g, [x, y, z]) => [x + g.toPackage.x, -(z - g.toPackage.z), y + g.toPackage.y];
// The switch lever for the bridge pickup, both, the neck pickup: turns in radians about the package's y axis, through leverFoot. As drawn it leans
// toward the bridge, by 0.356; upright and the same lean toward the neck are the other two (the two turns are ours, the lean is measured).
export const LEVER = Object.freeze([0, 0.356, 0.712]);
export const fromPackage = (g, [x, y, z]) => [x - g.toPackage.x, z - g.toPackage.y, -y + g.toPackage.z];

export const wayFromPackage = ([x, y, z]) => [x, z, -y]; // the same for a direction (a pointer's ray)

// ---- points on the neck ----
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const xAt = (g, u) => g.saddle + g.span * u;
export const uAt = (g, x) => (x - g.saddle) / g.span;
export const fretX = (g, fret) => xAt(g, share(fret));
export const stringPoint = (g, string, u) => { const { saddle, nut } = g.strings[string]; return [xAt(g, u), lerp(saddle[0], nut[0], u), lerp(saddle[1], nut[1], u)]; };
export const gapAt = (g, u) => { const z = (k) => lerp(g.strings[k].saddle[1], g.strings[k].nut[1], u); return (z(5) - z(0)) / 5; }; // from one string to the next

// Where a finger stands for a fret: behind its wire, a third of the way back to the one before (chosen for play: close to the wire, as taught).
// For the open string a little beyond the nut, clear of the first fret.
export const FINGER = 1 / 3;
export const fingerU = (fret) => (fret < 1 ? 1.02 : lerp(share(fret), share(fret - 1), FINGER));
export const fingerPoint = (g, string, fret) => { const u = fingerU(fret), p = stringPoint(g, string, u); return fret < 1 ? p : [p[0], g.fretTop + 0.0012, p[2]]; };

// The fret that a finger at u gives: it stops the string at the next wire toward the bridge. A finger right on the wire, or a little past
// it, still means that wire (PAST, a share of the space beyond it; on the real neck it would buzz there), so that touching a wire sounds it.
// The nut is treated alike: a touch on it is the open string.
export const PAST = 0.14;
export function fretAt(u) {
  if (u >= 1 - PAST * (1 - share(1))) return 0;
  const raw = -12 * Math.log2(Math.max(u, 1e-6)), wire = Math.floor(raw); // the wire just passed, on the nut's side
  const beyond = (share(wire) - u) / (share(wire) - share(wire + 1));
  return wire >= 1 && beyond < PAST ? wire : wire + 1;
}
export const PICK_END = share(FRETS) - 0.012; // the strings lie free from here to the saddles
export const PICK_FROM = 0.012, HEAD_TO = 1.075; // the saddles' own edge; how far beyond the nut a touch still means the open string
export const REST = 0.17; // where a string is plucked when the hand that picks is not the visitor's: between the two pickups

// What lies under a point of the string plane: { zone, string, across, fret, u, pluck }. `across` counts strings (2.4: past the third toward
// the fourth). zone: 'neck' (a fret), 'open' (over the nut), 'pick' (over the body), 'off' (beside the strings or past their ends).
export const BESIDE = 0.85; // how far beside the outer strings still counts, in gaps between strings
export function locate(g, [x, , z]) {
  const u = uAt(g, x), on = clamp(u, 0, 1), first = lerp(g.strings[0].saddle[1], g.strings[0].nut[1], on), across = (z - first) / gapAt(g, on), string = clamp(Math.round(across), 0, STRINGS - 1) || 0;
  const out = { zone: 'off', string, across, fret: 0, u, pluck: REST };
  if (across < -BESIDE || across > STRINGS - 1 + BESIDE || u < -0.01 || u > HEAD_TO) return out;
  if (fretAt(u) === 0) out.zone = 'open';
  else if (u < PICK_END) { out.zone = 'pick'; out.pluck = clamp(u, PICK_FROM, PICK_END); } else { out.zone = 'neck'; out.fret = Math.min(FRETS, fretAt(u)); }
  return out;
}
// The same for a strip on the screen that stands for the strings over the body (a phone has no room for both hands' places in one view):
// `across` as above, 0 at the middle of the thick string's lane, 5 at the thin one's.
export const strip = (across, pluck = REST) => ({ zone: 'pick', string: clamp(Math.round(across), 0, STRINGS - 1) || 0, across, fret: 0, u: pluck, pluck });
// Has a finger that slides really left its fret, or does it only tremble on the border? True once it is a tenth of the space past it.
export function leftFret(u, fret, rest = 0.1) {
  const wide = share(fret - 1) - share(fret), low = share(fret) - PAST * (share(fret) - share(fret + 1)), high = share(fret - 1) - PAST * wide;
  return u < low - rest * wide || u > high + rest * wide;
}
// The point where a line of sight meets the plane the strings lie in (origin and direction in the model's own coordinates), or null.
export function sight(g, origin, direction) {
  const slope = (g.strings[0].nut[0] - g.strings[0].saddle[0]) / g.span, height = (p) => p[1] - g.strings[0].saddle[0] - slope * (p[0] - g.saddle);
  const fall = direction[1] - slope * direction[0]; if (Math.abs(fall) < 1e-9) return null;
  const t = -height(origin) / fall; return t < 0 ? null : origin.map((v, k) => v + t * direction[k]);
}

// ---- the picture of a string ----
// Fills `out` (n points, xyz) with a string's middle line from the saddles to a little past the nut: pressed down behind its fret, pulled
// aside by a bend, swung by `swing` at the widest (in the model's units; the caller gives it a sign that changes with time, or draws the band
// between +swing and -swing); `aside` true: across the neck, where one who looks at its front sees it, else out of the front. A plucked string really runs between two mirrored corners: `corner` 1 shows that, 0 the smooth arch it becomes.
export const SHAPE_POINTS = 64;
export function stringShape(g, string, { fret = 0, press = fret > 0 ? 1 : 0, bend = 0, swing = 0, pluck = REST, corner = 0, aside: across = false } = {}, out = new Float32Array(SHAPE_POINTS * 3)) {
  const n = out.length / 3, stop = share(fret), finger = fingerU(fret), aside = bend * gapAt(g, finger) * 0.8;
  // points are spent where the line has corners: at the finger, at the wire, near the ends
  for (let i = 0; i < n; i++) {
    const part = i / (n - 1), knee = Math.round((n - 1) * 0.72) / (n - 1);
    const u = fret > 0 ? (part <= knee ? stop * (part / knee) : part < 0.86 ? lerp(stop, finger, (part - knee) / (0.86 - knee)) : lerp(finger, 1, (part - 0.86) / 0.14)) : part;
    const p = stringPoint(g, string, u), wire = g.fretTop + 0.0009, down = g.boardTop + 0.0016;
    if (fret > 0) {
      const base = u <= stop ? lerp(g.strings[string].saddle[0], wire, u / stop) : u <= finger ? lerp(wire, down, (u - stop) / (finger - stop)) : lerp(down, g.strings[string].nut[0], (u - finger) / (1 - finger));
      p[1] = lerp(p[1], base, press);
      p[2] += aside * (u <= finger ? u / finger : (1 - u) / (1 - finger));
    }
    if (swing && u < stop) {
      const s = u / stop, at = clamp(pluck / stop, 0.02, 0.98), tent = (v, top) => (v < top ? v / top : (1 - v) / (1 - top));
      const side = swing > 0 ? tent(s, at) : tent(s, 1 - at); // the corner runs round: one edge has it at the pluck, the other mirrored
      p[across ? 2 : 1] += swing * lerp(Math.sin(Math.PI * s), side, corner);
    }
    out[3 * i] = p[0]; out[3 * i + 1] = p[1]; out[3 * i + 2] = p[2];
  }
  return out;
}

// ---- how much of the neck fits a screen ----
// The view for a portrait phone: the neck stands upright, nut up, thick string left (up = +x, right = +z), the camera leaning back toward the
// bridge by `lean` degrees from straight above, which shortens the frets and not the gaps between strings. All sizes in CSS pixels.
export const PHONE = Object.freeze({ gap: 36, lean: 50, before: 34 }); // px between strings at the nut, degrees, px of the neck shown before the first fret of the view
export function neckView(g, { height, first = 0, gap = PHONE.gap, lean = PHONE.lean, before = PHONE.before } = {}) {
  const scale = gap / gapAt(g, 1), along = scale * Math.cos(lean * Math.PI / 180), from = share(first), to = from - (height - before) / along / g.span;
  const last = Math.min(FRETS, -12 * Math.log2(Math.max(to, share(FRETS)))), fret = (n) => (share(n - 1) - share(n)) * g.span * along;
  return { scale, along, from, to, frets: last - first, whole: Math.floor(last + 1e-9) - first, shortest: fret(Math.min(FRETS, Math.max(1, Math.floor(last)))), longest: fret(first + 1), width: 5 * gapAt(g, to) * scale, gapNear: gapAt(g, to) * scale };
}
