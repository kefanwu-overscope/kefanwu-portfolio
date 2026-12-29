// How the material tests' tour moves its model (new-tours-20261225): one pose from the tour's channels for the machine (package material-test-20261227/), the
// specimens, the fabric on its cutting table, the caliper and the bending fixture. Millimetres: project-model-tour-materialTest-setup-20261227.js.
// `lift` is the crosshead's place, and with it the one number behind a test: the strip, the film and the rod take their shape from it, and the chart its
// point (project-model-tour-materialTest-chart-20261227.js reads the same channel). So picture and curve cannot part.
import { Part, circle, mesh, rect } from './project-model-tour-solids-20261224.js';
import { bodyFrame } from './project-model-tour-vine-bodies-20261223.js';
import { bambooBodyParts } from './project-model-tour-vine-bamboo-20261223.js'; // the vine robot's own bamboo body, for the last beat
import { CALIPER, CELL_FOOT, CLOTH, FIXTURE, GAUGE, JAW, NOSE, NOSE_DOWN, ROD, S, STRIP, TABLE, toModel } from './project-model-tour-materialTest-setup-20261227.js';
import { FILM, FILM_ROWS, clamp01, filmAt, mix, rodAt, rodProfile, smooth } from './project-model-tour-materialTest-shapes-20261227.js';

export { NOSE_DOWN, S, toModel };
const UP = { o: [0, 0, 0], u: [0, 0, 1], v: [1, 0, 0], w: [0, 1, 0] }, FLAT = [Math.SQRT1_2, 0, 0, Math.SQRT1_2], STILL = [0, 0, 0, 1], step = (v) => [v[0] * S, -v[2] * S, v[1] * S];
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const about = ([x, y, z], angle) => { const s = Math.sin(angle / 2); return [x * s, y * s, z * s, Math.cos(angle / 2)]; };

// ---- the channels ----
// lift: the crosshead over its place at the start of a tension test, mm. strip: which fabric strip is in the grips (0 none, 1 MD, 2 TD, 3 45 degrees),
// film, rod: 1 while that specimen is in; there: how much of the specimen is there (0 to 1). tested: how many tests are done (the chart keeps their curves).
// cover: 1 while the cover's film is in the grips (the package's own; film: the one that is pulled).
// machine: 1 while the frame round the test section (housing, column, crosshead) is shown.
// named: the specimen's name written on it (not on the cover).
// sheet, table, frame, caliper, tools, body: 1 while that set is on the stage. drawn: how many of the three outlines are on the fabric. press: 1 when
// the clear strip lies on it. head: where the cutter's head is along the cut, mm. free: 0 to 1, the cut strip coming clear. angle: the turning
// outline's angle from the machine direction. gap: what the caliper reads. rodIn: the rod on its way to the supports.
export const RESTING = Object.freeze({ lift: 0, cover: 1, machine: 1, named: 0, strip: 0, film: 0, rod: 0, there: 1, tested: 0, sheet: 0, drawn: 0, table: 0, press: 0, head: -126, free: 0, frame: 0, angle: 0, caliper: 0, gap: CALIPER.open, tools: 0, rodIn: 1, body: 0, lay: 0, piece: 0, rest: 0, swing: 0 });

// ---- a specimen on its way (last-fixes-20261228) ----
// lay: 0 upright between the jaws, 1 flat on the cutting table. On the way it first slides forward, out of the jaws, and then tips over (or the other way
// round), so that the strip a step ends with is the strip the next one begins with. piece: the strip just cut, once the cloth round it has gone.
// rest: 1 while the cloth lies there without the strip in front. swing: the turning outline's angle on its way from the 45 degree strip to zero, degrees.
const OUT = 52, MIDDLE = (STRIP.from + STRIP.to) / 2;
const carriedTo = (lay, [x, y, z], bias = 0) => {
  const off = smooth(lay / 0.42), tip = smooth((lay - 0.3) / 0.7), turned = smooth((lay - 0.45) / 0.55);
  return { middle: [x * tip, mix(MIDDLE, y, tip), mix(OUT * off, z, tip)], turn: times(about([0, 0, 1], bias * turned * Math.PI / 180), about([0, -1, 0], tip * Math.PI / 2)), tip };
};
const spun = ([x, y, z, w], v) => { const a = [y * v[2] - z * v[1] + w * v[0], z * v[0] - x * v[2] + w * v[1], x * v[1] - y * v[0] + w * v[2]]; return [v[0] + 2 * (y * a[2] - z * a[1]), v[1] + 2 * (z * a[0] - x * a[2]), v[2] + 2 * (x * a[1] - y * a[0])]; };
// A part whose own middle (mm) is to stand at `middle` (mm), turned and stretched.
const placed = (own, middle, turn, scale = [1, 1, 1]) => { const from = spun(turn, step(own).map((v, k) => v * scale[k])); return { position: step(middle).map((v, k) => v - from[k]), quaternion: turn }; };
const FLAT_BACK = about([0, -1, 0], -Math.PI / 2); // (from flat on the table to upright)
// A specimen comes in and goes out at the front, along its own width, between the open jaws.
const ASIDE = 46, aside = (there) => ASIDE * (1 - smooth(there));

// ---- white marker letters, as strokes in a box 0.62 wide and 1 high ----
const arc = (cx, cy, r, from, to, n = 10, k = 1) => Array.from({ length: n + 1 }, (unused, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [cx + r * k * Math.cos(t), cy + r * Math.sin(t)]; });
const LETTERS = { M: [[[0, 0], [0.04, 1], [0.31, 0.3], [0.58, 1], [0.62, 0]]], T: [[[0, 1], [0.6, 1]], [[0.3, 1], [0.3, 0]]], D: [[[0.04, 0], [0.04, 1]], arc(0.06, 0.5, 0.5, 90, -90, 12, 1)], 1: [[[0.14, 0.78], [0.34, 1], [0.34, 0]]],
  4: [[[0.42, 0], [0.42, 1], [0.02, 0.32], [0.62, 0.32]]], 5: [[[0.54, 1], [0.12, 1], [0.09, 0.56]], arc(0.27, 0.32, 0.31, 125, -140, 12, 1)], '-': [[[0.1, 0.48], [0.5, 0.48]]], '°': [arc(0.16, 0.86, 0.14, 0, 360, 10)] };
// A line of writing as ribbons: put(along, across) gives a point in mm; normal its face.
function writing(text, high, put, normal, width = 1.3) {
  const part = new Part(); let at = 0;
  for (const letter of text) {
    for (const stroke of LETTERS[letter]) {
      const smoothed = stroke.length > 6, runs = smoothed ? [stroke] : stroke.slice(1).map((p, i) => [stroke[i], p]);
      for (const run of runs) {
        const P = [], N = [], T = [];
        run.forEach((p, i) => { const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], end = smoothed ? 0 : (i ? 1 : -1) * width * 0.42; for (const s of [1, -1]) { P.push(put(at + p[0] * high + end * d[0] - s * d[1] * width / 2, p[1] * high + end * d[1] + s * d[0] * width / 2)); N.push(normal); } });
        for (let i = 0; i < run.length - 1; i++) { const v = 2 * i; T.push([v, v + 1, v + 2], [v + 1, v + 3, v + 2]); }
        part.push('ink', P, N, T);
      }
    }
    at += high * (letter === '°' ? 0.4 : 0.86);
  }
  return { part, long: at };
}

// ---- the tour's own parts ----
export const PARTS = [], PLACE = new Map(), HIDDEN = Object.freeze({ position: [0, 0, 0], quaternion: STILL, visible: false });
const own = (spec, where) => { PARTS.push(Object.freeze(spec)); PLACE.set(spec.name, where); };
const here = (opacity = 1, more = {}) => ({ position: [0, 0, 0], quaternion: STILL, visible: opacity > 0.002, opacity: Math.min(1, opacity), ...more });
const solid = (name, make, material, where, more = {}) => own({ name, material, build: () => { const part = make(); return mesh(part, [...part.slots.keys()][0], toModel); }, ...more }, where);
const CHALK = Object.freeze({ color: '#f1f2f0', roughness: 0.9, side: 'double', offset: 2 });

// The fabric's weave, drawn about four times coarser than it is so that its two directions can be seen: threads along X (the machine direction) over and
// under threads across; each fades out before it is finer than the screen's pixels.
const WEAVE = Object.freeze({ key: 'material-weave', vertexHead: 'varying vec3 vCloth;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvCloth = position / 0.002;']], fragmentHead: 'varying vec3 vCloth;',
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	vec2 weaveAt = vec2(vCloth.x, vCloth.y) / 2.2;
	float weaveFine = max(length(dFdx(weaveAt)), length(dFdy(weaveAt)));
	vec2 weaveCell = floor(weaveAt), weaveIn = fract(weaveAt) - 0.5;
	float weaveOver = mod(weaveCell.x + weaveCell.y, 2.0);
	float weaveAcross = weaveOver > 0.5 ? weaveIn.y : weaveIn.x, weaveAlong = weaveOver > 0.5 ? weaveIn.x : weaveIn.y;
	float weaveLit = (1.0 - 3.2 * weaveAcross * weaveAcross) * (1.0 - 2.4 * weaveAlong * weaveAlong) * (weaveOver > 0.5 ? 1.25 : 0.8);
	diffuseColor.rgb *= mix(0.35 + 1.05 * weaveLit, 0.72, smoothstep(0.22, 0.6, weaveFine));`]] });
const CLOTH_LOOK = Object.freeze({ color: '#1f2023', roughness: 0.8, metalness: 0, shader: WEAVE });
const flat = (x0, z0, x1, z1) => () => new Part().plate('cloth', UP, rect(z0, x0, z1, x1), [], CLOTH.y, CLOTH.y + CLOTH.thick);
const onTable = (c, out = 0, more = {}) => here(c.sheet, { position: step([0, TABLE, out]), ...more });
solid('mt-cloth', flat(-CLOTH.x, CLOTH.back, CLOTH.x, CLOTH.cut), CLOTH_LOOK, ({ channels: c }) => onTable(c));
export const FREE = 17; // how far the cut strip comes clear, mm
solid('mt-cloth-strip', flat(-CLOTH.x, CLOTH.cut, CLOTH.x, CLOTH.front), CLOTH_LOOK, ({ channels: c }) => {
  if (c.rest || !(c.sheet || c.piece)) return HIDDEN;
  if (!c.piece || c.lay >= 1) return onTable({ sheet: Math.max(c.sheet, c.piece) }, FREE * smooth(c.free));
  const { middle, turn, tip } = carriedTo(c.lay, [0, TABLE + CLOTH.y + CLOTH.thick / 2, (CLOTH.cut + CLOTH.front) / 2 + FREE]), scale = [1, 1, mix(0.45, 1, tip)]; // (drawn thicker on the table than between the jaws)
  return here(c.piece, { ...placed([0, CLOTH.y + CLOTH.thick / 2, (CLOTH.cut + CLOTH.front) / 2], middle, times(turn, FLAT_BACK), scale), scale });
});
// The three outlines and their names. Along the machine direction: the strip in front of the cut; the other two lie further back on the piece.
const CHALK_Y = CLOTH.y + CLOTH.thick + 0.06;
const outline = (cx, cz, long, wide, degrees, w = 1.5) => () => {
  const part = new Part(), a = degrees / 180 * Math.PI, put = (u, v) => [cx + u * Math.cos(a) + v * Math.sin(a), CHALK_Y, cz - u * Math.sin(a) + v * Math.cos(a)];
  const edge = (u0, v0, u1, v1) => { const p = [put(u0, v0), put(u0, v1), put(u1, v1), put(u1, v0)]; part.push('chalk', p, p.map(() => [0, 1, 0]), [[0, 1, 2], [0, 2, 3]]); }, U = long / 2, V = wide / 2;
  edge(-U, V - w, U, V); edge(-U, -V, U, -V + w); edge(-U, -V + w, -U + w, V - w); edge(U - w, -V + w, U, V - w); return part;
};
const LINES = [['md', 0, (CLOTH.cut + CLOTH.front) / 2, 178.5, 25, 0, 'MD'], ['td', -74, -78, 178, 25, 90, 'TD'], ['bias', 16, -75, 178, 25, 45, '45°']];
LINES.forEach(([name, x, z, long, wide, degrees, text], k) => {
  const a = degrees / 180 * Math.PI, u = [Math.cos(a), 0, -Math.sin(a)], v = [-Math.sin(a), 0, -Math.cos(a)], shown = ({ channels: c }) => onTable(c, k ? 0 : FREE * smooth(c.free), { opacity: Math.min(c.sheet, clamp01(c.drawn - k)) * (k ? 1 - c.table * 0.999 : c.rest ? 0 : 1) });
  const seen = (pose) => { const p = shown(pose); return { ...p, visible: p.opacity > 0.002 }; };
  solid(`mt-line-${name}`, outline(x, z, long, wide, degrees), { ...CHALK, transparent: true }, seen, { shadow: false, renderOrder: 3.2 });
  solid(`mt-name-${name}`, () => writing(text, 13, (s, up) => [x + u[0] * (s - (text.length * 11.2) / 2) + v[0] * (up - 6.5), CHALK_Y, z + u[2] * (s - (text.length * 11.2) / 2) + v[2] * (up - 6.5)], [0, 1, 0], 1.7).part, { ...CHALK, transparent: true }, seen, { shadow: false, renderOrder: 3.2 });
});
// The cut behind the blade: a line that grows with the head, until the strip comes clear.
solid('mt-kerf', () => new Part().plate('cut', UP, rect(CLOTH.cut - 0.55, 0, CLOTH.cut + 0.55, 1), [], CLOTH.y, CHALK_Y), { color: '#6f9cc0', roughness: 0.6 }, ({ channels: c }) => { const long = Math.min(CLOTH.x, c.head) + CLOTH.x; return c.table > 0.9 && long > 0.5 && c.free < 0.2 ? here(1 - smooth(c.free / 0.2), { position: step([-CLOTH.x, TABLE, 0]), scale: [long, 1, 1] }) : HIDDEN; }, { shadow: false });
// The outline that turns over the fabric, about the middle of what is left of it.
export const TURN = Object.freeze({ x: 0, z: (CLOTH.back + CLOTH.cut) / 2 });
solid('mt-turning', outline(0, 0, 178, 25, 0, 3), { color: '#6db7e8', roughness: 0.9, side: 'double', offset: 2, emissive: '#2f7fb5', emissiveIntensity: 0.55 }, ({ channels: c }) => {
  if (!c.frame) return HIDDEN;
  if (c.lay >= 1) return here(c.frame, { position: step([TURN.x, TABLE, TURN.z]), quaternion: about([0, 0, 1], (c.angle + c.swing) * Math.PI / 180) });
  // (then it stands up into the grips: the next specimen's outline; its lower end stays over the cloth on the way)
  const { middle, turn, tip } = carriedTo(c.lay, [TURN.x, TABLE + CHALK_Y, TURN.z]); middle[1] += 240 * tip * (1 - tip);
  return here(c.frame, placed([0, CHALK_Y, 0], middle, times(turn, FLAT_BACK)));
}, { shadow: false });

// The writing on the fabric strips in the grips; it stretches with them.
const along = (c, y) => JAW.low + (y - JAW.low) * (1 + c.lift / GAUGE);
export const NARROW = Object.freeze([0, 0.03, 0.03, 0.08]); // how much narrower a strip is drawn at 20 mm (not measured)
// (laid down it is as long as it was cut again: the machine cut MD strip onto its own outline, the 45 degree one onto the outline that will turn)
const LAID = [null, [0, TABLE + 0.9, (CLOTH.cut + CLOTH.front) / 2], null, [TURN.x, TABLE + 0.9, TURN.z]];
const strained = (c) => {
  const held = c.lay ? 1 - smooth(c.lay / 0.6) : 1, k = 1 + held * c.lift / GAUGE, scale = [1, 1 - held * NARROW[c.strip] * clamp01(c.lift / 20), k];
  if (!c.lay) return { position: [0, -aside(c.there) * S, JAW.low * S * (1 - k)], quaternion: STILL, scale };
  const { middle, turn } = carriedTo(c.lay, LAID[c.strip] || LAID[1], c.strip === 3 ? 45 : 0);
  return { ...placed([0, MIDDLE, 0], [middle[0], middle[1] + (MIDDLE - JAW.low) * (k - 1), middle[2]], turn, scale), scale };
};
['MD-1', 'TD-1', '45-1'].forEach((text, i) => solid(`mt-mark-${text}`, () => writing(text, 11, (s, up) => [STRIP.thick / 2 + 0.12, JAW.low + 22 + s, up - 5.5], [1, 0, 0], 1.25).part, CHALK, ({ channels: c }) => { const seen = c.there * c.named * (1 - smooth(c.lay / 0.35)); return c.strip === i + 1 && seen > 0 ? { ...here(seen), ...strained(c) } : HIDDEN; }, { shadow: false, opening: i === 0 }));

// The film: clear, without an outline. Every point follows filmAt(lift). On a white page a clear sheet shows by its sheen and by its cut sides: soft light bands
// lie along it, a little aslant and wandering as on the photographed strip, between a thin grey; over the last millimetres the tone deepens towards the cut
// (light runs to a sheet's edge). Drawn out it keeps them, closer together.
const FACES = FILM_ROWS + 1, HALF = FILM.width / 2;
const filmKey = ({ channels: c }) => (c.film ? `${c.lift}` : 'off');
const ACROSS = [-1, -0.965, -0.91, -0.83, ...Array.from({ length: 17 }, (unused, k) => -0.72 + 0.09 * k), 0.83, 0.91, 0.965, 1], COLS = ACROSS.length;
const bell = (d) => Math.exp(-d * d);
const FILM_TONE = [[0.33, 0.42, 0.47], [0.9, 0.95, 0.97], [0.075, 0.13, 0.17]]; // the sheet, its sheen, its cut side (linear)
function filmTone(row, at) {
  const v = row / FILM_ROWS, wander = 0.1 * Math.sin(5.2 * v + 0.6) + 0.05 * Math.sin(13 * v);
  const sheen = 0.85 * bell((at + 0.42 - 0.5 * (v - 0.5) - wander) / 0.17) * (0.6 + 0.4 * Math.sin(4.1 * v + 1)) + 0.5 * bell((at - 0.38 - 0.35 * (v - 0.5) + wander) / 0.1) * (0.5 + 0.5 * Math.sin(6.3 * v - 0.7));
  const side = 0.85 * smooth((Math.abs(at) - 0.86) / 0.14), body = FILM_TONE[0].map((c, k) => mix(c, FILM_TONE[1][k], clamp01(sheen)));
  return body.map((c, k) => mix(c, FILM_TONE[2][k], side));
}
own({ name: 'mt-film', material: { color: '#ffffff', vertexColors: true, transparent: true, side: 'double', roughness: 0.16, metalness: 0 }, vertices: COLS * FACES, shadow: false, changed: filmKey, renderOrder: 3,
  index: () => { const out = []; for (let i = 0; i < FILM_ROWS; i++) for (let k = 0; k < COLS - 1; k++) { const a = i * COLS + k; out.push(a, a + 1, a + COLS, a + 1, a + COLS + 1, a + COLS); } return Uint32Array.from(out); },
  colors: () => Float32Array.from(Array.from({ length: FACES }, (unused, i) => ACROSS.flatMap((at) => filmTone(i, at))).flat()),
  positions(pose, out) { filmAt(pose.channels.lift).forEach(([y, w], i) => ACROSS.forEach((at, k) => { const p = toModel([0, JAW.low + y, at * HALF * w]); for (let c = 0; c < 3; c++) out[3 * (i * COLS + k) + c] = p[c]; })); return out; } }, ({ channels: c }) => (c.film ? here(0.6 * c.there, { position: step([0, 0, aside(c.there)]) }) : HIDDEN));

// The intact specimen has one continuous skin. After peak load only the
// tension side opens. The flat cut faces use their own normals at the rim.
export const travelOf = (c) => Math.max(0, NOSE_DOWN - c.lift);
const LONG = ROD.length / 2, ROUND = 72, RINGS = [1, 0.8, 0.58, 0.32];
const STATIONS = [0, 0.25, 0.5, 0.8, 1.2, 1.7, 2.3, 3, 4, 5.2, 7, 10, 14, 19, 25, 31, 37, 44, 60, 80, 100, 120, 140, LONG];
const chance = (i, seed) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
const fibres = Array.from({ length: ROUND }, (_, i) => {
  const angle = i * 2 * Math.PI / ROUND, noise = (seed) => chance(i, seed);
  // (a strand here and there is darker than the rest, as on the photographed rods)
  return { cos: Math.cos(angle), sin: Math.sin(angle), up: ROD.radius * Math.cos(angle), side: ROD.radius * Math.sin(angle), grain: noise(2) * (noise(8) > 0.84 ? 0.35 : 1), split: noise(4), phase: noise(6) * 6.28 };
});
// How far a level of the section is broken through, 0 to 1: the lower fibres go first.
const brokenAt = (crack, up) => smooth((crack - (1 + up / ROD.radius) / 2) * 5);
function specimen(half) {
  const left = STATIONS.slice(1).reverse().map(x => -x);
  const rows = half === 0 ? [...left, ...STATIONS] : half < 0 ? [...left, 0] : STATIONS;
  // Each end is closed by rings of its own, so that a broken one is as rough as torn wood.
  const count = rows.length * ROUND, face = RINGS.length * ROUND + 1, vertices = count + 2 * face;
  function index() {
    const faces = [];
    for (let i = 0; i < count - ROUND; i++) {
      const next = (i + 1) % ROUND ? i + 1 : i + 1 - ROUND;
      faces.push(i, next, i + ROUND, next, next + ROUND, i + ROUND);
    }
    for (const last of [0, 1]) {
      const from = count + last * face, add = (a, b, c) => (last ? faces.push(a, b, c) : faces.push(a, c, b));
      for (let r = 0; r < RINGS.length; r++) for (let k = 0; k < ROUND; k++) {
        const a = from + r * ROUND + k, b = from + r * ROUND + (k + 1) % ROUND;
        if (r === RINGS.length - 1) add(a, b, from + face - 1); else { add(a, b, a + ROUND); add(b, b + ROUND, a + ROUND); }
      }
    }
    return Uint32Array.from(faces);
  }
  function colors() {
    const color = new Float32Array(3 * vertices);
    for (let i = 0; i < count; i++) {
      const { grain, phase } = fibres[i % ROUND], x = rows[Math.floor(i / ROUND)];
      const tone = 0.6 + 0.4 * grain + 0.07 * Math.sin(x / 23 + phase) + 0.035 * Math.sin(x / 43);
      color.set([0.65 * tone, 0.46 * tone, 0.22 * tone], 3 * i);
    }
    for (const last of [0, 1]) for (let i = 0; i < face; i++) {
      // (torn: pale fresh strands and the brown between them; a sawn end is even)
      const torn = half && (last ? rows.at(-1) : rows[0]) === 0, pick = torn ? chance(i, 11) : 0.55, brown = torn && chance(i, 13) > 0.72;
      color.set(brown ? [0.2, 0.105, 0.04] : [mix(0.3, 0.6, pick), mix(0.17, 0.42, pick), mix(0.06, 0.2, pick)], 3 * (count + last * face + i));
    }
    return color;
  }
  function positions({ channels }, out) {
    const shape = rodAt(travelOf(channels)), profile = rodProfile(shape), point = [0, 0, 0];
    let offset = 0;
    const put = (x, up, z) => {
      profile(x, up, z, half, point);
      out[offset++] = point[0] * S;
      out[offset++] = -z * S;
      out[offset++] = (point[1] + ROD.y) * S;
    };
    for (const x of rows) for (const { up, side, split } of fibres) {
      // A positive setback on each half keeps broken fibres out of the
      // opposite face. Feather it along the grain away from the split.
      put(x + half * brokenAt(shape.crack, up) * split * 1.9 * Math.max(0, 1 - Math.abs(x) / 7), up, side);
    }
    for (const last of [0, 1]) {
      const from = last ? count - ROUND : 0, x = last ? rows.at(-1) : rows[0];
      out.copyWithin(offset, from * 3, (from + ROUND) * 3); offset += ROUND * 3;
      const deep = (up, seed) => (x === 0 ? half * brokenAt(shape.crack, up) * chance(seed, 17) * 2.3 : 0);
      for (let r = 1; r < RINGS.length; r++) fibres.forEach(({ up, side }, k) => put(x + deep(up * RINGS[r], r * ROUND + k), up * RINGS[r], side * RINGS[r]));
      put(x + deep(0, 5), 0, 0);
    }
    return out;
  }
  const name = half ? (half < 0 ? 'mt-rod-left' : 'mt-rod-right') : 'mt-rod-whole';
  own({ name, material: { color: '#ffffff', vertexColors: true, roughness: 0.8 },
    vertices, index, colors, positions, changed: ({ channels }) => travelOf(channels) }, rodPlace(half));
}
const rodPlace = (half) => ({ channels: c }) => {
  if (!c.rod || (rodAt(travelOf(c)).crack > 0) !== Boolean(half)) return HIDDEN;
  const approach = 1 - smooth(c.rodIn);
  return here(c.there, { position: step([0, 34 * approach, 95 * approach]) });
};
for (const half of [0, -1, 1]) specimen(half);

// The torn fibres: thin tapering strands standing out of each half's broken face, along that half's own grain; the lower ones longer, and on the underside a
// few long slivers that peeled off (the lab's photograph of a broken rod shows both). Each comes out as the break passes its level, so a time gives one picture.
// Their number, places and lengths are drawn, not measured.
const STRANDS = 60, SLIVERS = [[-1, 0.95, 0.35, 8, 5.6, 0.34], [-1, 0.93, -0.5, 6, 3.4, 0.26], [1, 0.95, -0.2, 7, 3.9, 0.3], [1, 0.92, 0.62, 5, 2.4, 0.24]]; // [half, how low (share of the radius), side, root, how far out, half width]
const strandsOf = (half) => {
  const list = [];
  for (let i = 0; i < STRANDS; i++) {
    const k = i + (half < 0 ? 0 : 200), r = 0.94 * Math.sqrt(chance(k, 21)), a = 2 * Math.PI * chance(k, 22), low = (1 - r * Math.cos(a)) / 2;
    if (low < 0.22) continue; // (under the nose the wood is crushed, not torn)
    list.push({ up: r * Math.cos(a) * ROD.radius, side: r * Math.sin(a) * ROD.radius, root: 2.8, out: (0.25 + 2.7 * chance(k, 23) ** 1.8) * (0.35 + 0.65 * low), wide: mix(0.1, 0.3, chance(k, 24)), thin: mix(0.07, 0.16, chance(k, 25)), tip: (chance(k, 26) - 0.5) * 0.34, yaw: (chance(k, 27) - 0.5) * 0.3, tone: chance(k, 28) });
  }
  SLIVERS.forEach(([own, low, side, root, out, wide], i) => { if (own === half) list.push({ up: -low * ROD.radius * Math.sqrt(1 - side * side * 0.98), side: side * low * ROD.radius, root, out, wide, thin: 0.11, tip: -0.1 - 0.05 * i, yaw: 0.05 * (i % 2 ? 1 : -1), tone: 0.8 }); });
  return list;
};
const ALONG = [0, 0.45, 0.8, 1], TAPER = [1, 0.85, 0.5, 0.04];
for (const half of [-1, 1]) {
  const strands = strandsOf(half), each = ALONG.length * 4;
  own({ name: `mt-splinter-${half < 0 ? 'left' : 'right'}`, material: { color: '#ffffff', vertexColors: true, roughness: 0.85, side: 'double' }, vertices: strands.length * each, changed: ({ channels }) => travelOf(channels),
    index: () => Uint32Array.from(strands.flatMap((unused, n) => ALONG.slice(1).flatMap((u, i) => [0, 1, 2, 3].flatMap((k) => { const a = n * each + 4 * i + k, b = n * each + 4 * i + (k + 1) % 4; return [a, b, a + 4, b, b + 4, a + 4]; })))),
    colors: () => Float32Array.from(strands.flatMap(({ tone }) => ALONG.flatMap((u) => Array(4).fill([mix(0.3, 0.6, tone * 0.7 + 0.3 * u), mix(0.17, 0.42, tone * 0.7 + 0.3 * u), mix(0.06, 0.2, tone * 0.7 + 0.3 * u)]).flat()))),
    positions({ channels }, out) {
      const shape = rodAt(travelOf(channels)), profile = rodProfile(shape), P = [0, 0, 0], Q = [0, 0, 0]; let o = 0;
      for (const { up, side, root, out: far, wide, thin, tip, yaw } of strands) {
        profile(half * root, up, side, half, P); profile(half * (root + 2.5), up, side, half, Q);
        const l = Math.hypot(P[0] - Q[0], P[1] - Q[1]) || 1, d = [(P[0] - Q[0]) / l, (P[1] - Q[1]) / l], open = brokenAt(shape.crack, up), long = root - 0.4 + (far + 0.4) * open;
        ALONG.forEach((u, i) => {
          const run = long * u, lift = tip * open * run * u * Math.sign(d[0] || 1) * -half, over = yaw * open * run * u, w = wide * TAPER[i], h = thin * TAPER[i], x = P[0] + d[0] * run - d[1] * lift, y = P[1] + d[1] * run + d[0] * lift;
          for (const [a, b] of [[-w, -h], [w, -h], [w, h], [-w, h]]) { out[o++] = (x - d[1] * b * -half) * S; out[o++] = -(P[2] + over + a) * S; out[o++] = (y + Math.abs(d[0]) * b + ROD.y) * S; }
        });
      }
      return out;
    } }, rodPlace(half));
}

// The caliper's reading: five digits of seven segments and a point, on its display.
const SEGMENTS = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcfgd', ' ': '' };
const BARS = { a: [0.12, 0.93, 0.88, 1], b: [0.86, 0.54, 1, 0.92], c: [0.86, 0.08, 1, 0.46], d: [0.12, 0, 0.88, 0.07], e: [0, 0.08, 0.14, 0.46], f: [0, 0.54, 0.14, 0.92], g: [0.12, 0.465, 0.88, 0.535] };
export const reading = (gap) => gap.toFixed(2).padStart(6, ' ');
own({ name: 'mt-reading', material: { color: '#15181a', roughness: 0.6, side: 'double' }, vertices: 4 * 36, shadow: false, changed: ({ channels: c }) => (c.caliper > 0 ? c.gap.toFixed(2) : 'off'),
  index: () => Uint32Array.from(Array.from({ length: 36 }, (unused, i) => [4 * i, 4 * i + 1, 4 * i + 2, 4 * i, 4 * i + 2, 4 * i + 3]).flat()),
  positions({ channels: c }, out) {
    const text = reading(c.gap), digits = [...text.replace('.', '')], bars = [];
    digits.forEach((d, i) => { const x = 29.5 + 7.2 * i + (i > 2 ? 1.6 : 0); for (const k of 'abcdefg') bars.push(SEGMENTS[d].includes(k) ? BARS[k].map((v, n) => (n % 2 ? 42 + 9.5 * v : x + 5 * v)) : null); }); bars.push([50.6, 42, 51.8, 43.2]);
    bars.forEach((b, i) => { const at = b ? [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]] : Array(4).fill([30, 45]); at.forEach(([a, h], k) => { const p = toModel([CALIPER.x + 12.95, JAW.low + a, h]); for (let n = 0; n < 3; n++) out[12 * i + 3 * k + n] = p[n]; }); }); return out;
  } }, ({ channels: c }) => (c.caliper > 0 ? here(c.caliper, { position: step([42 * (1 - smooth(c.caliper)), c.gap, 0]) }) : HIDDEN));

// The vine robot's bamboo body, short: what the numbers are for.
// (body 0 to 1: its rods come in from the right, then the tube closes round them; 1 to 2: the tube clears again and the rods go on to the right)
export const BODY_AT = 330;
const RODS = 9, BODY = bambooBodyParts({ name: 'mt-vine', frame: bodyFrame({ origin: toModel([-118, BODY_AT, 0]), x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0], unit: S }), progress: ({ channels: c }) => (c.body ? 1 : null), options: { rods: RODS } });
for (const spec of BODY.parts) own(spec.instances ? { ...spec, fadeInstances: true } : spec, ({ channels: c }) => here(spec.name === 'mt-vine-rods' ? smooth(c.body / 0.5) * (1 - smooth((c.body - 1.45) / 0.55)) : smooth((c.body - 0.35) / 0.65) * (1 - smooth((c.body - 1) / 0.6)), { position: step([150 * (1 - smooth(c.body / 0.7)) + 200 * smooth(c.body - 1), 0, 0]) }));
export const BODY_PARTS = Object.freeze(BODY.parts.map(({ name }) => name));

// ---- the kits ----
const KIT = (c, position, more = {}) => ({ position: step(position), quaternion: FLAT, visible: true, ...more });
const table = (position, more) => ({ channels: c }) => (c.table > 0.002 ? KIT(c, position(c), { opacity: c.table, ...(more ? more(c) : {}) }) : HIDDEN);
const corners = ([x0, y0, z0], [x1, y1, z1]) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z) => [x, y, z])));
const bend = (position) => ({ channels: c }) => (c.tools > 0.002 ? KIT(c, position(c), { opacity: c.tools }) : HIDDEN);
const gauge = (position) => ({ channels: c }) => (c.caliper > 0.002 ? KIT(c, position(c), { opacity: c.caliper }) : HIDDEN);
const FINISHES = Object.freeze({
  'Blue table': ['#1c4871', 0.55, 0], 'Printed line': ['#dfe8ee', 0.6, 0], 'Light grey casting': ['#96999d', 0.55, 0], 'Grey head': ['#8f9397', 0.5, 0], 'Red stop button': ['#c3242a', 0.4, 0], 'Clear strip': ['#cfe2ee', 0.1, 0, 0.34],
  'Blue table edge': ['#173a5a', 0.6, 0], 'Printed grid': ['#4d7ea8', 0.6, 0], 'Bright rail': ['#c4c8cb', 0.24, 0.85],
  'Turned steel': ['#b2b6b9', 0.32, 0.85], 'Ground tool steel': ['#8f8a86', 0.42, 0.8, 0, 'x'], 'Ground support block': ['#9a948f', 0.45, 0.8, 0, 'd'], 'Dark tool steel': ['#625b56', 0.46, 0.75, 0, 'y'], 'Blackened steel': ['#2c2e30', 0.46, 0.5], 'Hardened steel': ['#b4b8ba', 0.36, 0.85], 'Spring wire': ['#b5b8ba', 0.3, 0.85], 'Dark recess': ['#26282a', 0.6, 0.2], 'Black chrome case': ['#2a2c2f', 0.28, 0.6], 'Grey display': ['#a9b1aa', 0.35, 0],
});
// Ground and worn steel (the bending fixture): fine scratches the way it was ground, along the bar ('x'), up the blade ('y') or slantwise ('d'), and faint
// blotches (a kit file's whole numbers are brought back to millimetres first); both fade out before they are finer than the screen's pixels.
function groundLook(material, way) {
  const along = { x: 'vec3(p.x * 0.07, p.y * 3.4, p.z * 3.4)', y: 'vec3(p.x * 1.9, p.y * 0.07, p.z * 1.9)', d: 'vec3((p.x + p.y) * 0.09, (p.x - p.y) * 2.4, p.z * 2.4)' }[way];
  material.userData.ground = way; material.customProgramCacheKey = () => `material-ground-${way}`;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec3 vGround;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvGround = (position - 32768.0) * 0.01;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `varying vec3 vGround;
float groundHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float groundNoise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(groundHash(i), groundHash(i + vec3(1, 0, 0)), f.x), mix(groundHash(i + vec3(0, 1, 0)), groundHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(groundHash(i + vec3(0, 0, 1)), groundHash(i + vec3(1, 0, 1)), f.x), mix(groundHash(i + vec3(0, 1, 1)), groundHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float groundTone(vec3 p) { vec3 q = ${along}; float fine = max(length(dFdx(q)), length(dFdy(q))); return (groundNoise(q) - 0.5) * (1.0 - smoothstep(0.35, 0.9, fine)) + 0.55 * (groundNoise(p * 0.11 + 7.0) - 0.5); }
void main() {`).replace('#include <color_fragment>', '#include <color_fragment>\n\tfloat groundAt = groundTone(vGround);\n\tdiffuseColor.rgb *= 1.0 + 0.12 * groundAt;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(roughnessFactor + 0.13 * groundAt, 0.12, 1.0);');
  };
}
const KITS = [
  { name: 'mt-table', file: 'cutter', node: 'table', frame: corners([-259, -9, -230], [256, 56, 52]), place: table(() => [0, TABLE, CLOTH.cut]) },
  { name: 'mt-press', file: 'cutter', node: 'press', frame: corners([-232, 0, -30], [232, 3, -3]), place: table((c) => [0, TABLE + 14 * (1 - smooth(c.press)), CLOTH.cut]) },
  { name: 'mt-head', file: 'cutter', node: 'head', frame: corners([-24, 14, -26], [24, 65, 26]), place: table((c) => [c.head, TABLE, CLOTH.cut]) },
  { name: 'mt-blade', file: 'cutter', node: 'blade', frame: corners([-22, -22, -1], [22, 22, 1]), place: table((c) => [c.head, TABLE + 21.9, CLOTH.cut], (c) => ({ quaternion: times(FLAT, about([0, 0, 1], -c.head / 22.4)) })) },
  { name: 'mt-caliper', file: 'caliper', node: 'beam', frame: corners([0, -26, -8], [4, 212, 56]), place: gauge((c) => [CALIPER.x + 42 * (1 - smooth(c.caliper)), JAW.low, 0]) },
  { name: 'mt-caliper-slide', file: 'caliper', node: 'slide', frame: corners([0, 0, -8], [13, 84, 64]), place: gauge((c) => [CALIPER.x + 42 * (1 - smooth(c.caliper)), JAW.low + c.gap, 0]) },
  { name: 'mt-fixture', file: 'bending', node: 'fixture', frame: corners([-69, -9, -19], [69, 54, 19]), place: bend(() => [0, FIXTURE.origin, 0]) },
  { name: 'mt-nose', file: 'bending', node: 'nose', frame: corners([-20, 0, -20], [20, 105, 20]), place: bend((c) => [0, CELL_FOOT - NOSE.long + c.lift, 0]) },
];
export const ASSETS = Object.freeze({
  base: 'assets/model-tour/material-test-20270118/', wait: 1500, sets: [['cutter'], ['caliper'], ['bending']],
  files: { cutter: { file: 'cutter.42b990c2ce8d7054.glb.gz', scale: S }, caliper: { file: 'caliper.a0d972096a56f05b.glb.gz', scale: S }, bending: { file: 'bending.b6fd1990d8fba06d.glb.gz', scale: S } },
  parts: KITS.map(({ place, ...part }) => ({ ...part, material: {} })), // (no distance fade: a part that has one takes no part in the shade, and what stands behind it would shade it)
  finish: ({ THREE }) => {
    const made = new Map();
    return { get(name) { const f = FINISHES[name]; if (!f) return null; if (!made.has(name)) made.set(name, new THREE.MeshPhysicalMaterial({ name, color: f[0], roughness: f[1], metalness: f[2], ...(f[3] ? { transparent: true, opacity: f[3], depthWrite: false } : {}) })); if (f[4] && !made.get(name).userData.ground) groundLook(made.get(name), f[4]); return made.get(name); }, dispose() { for (const m of made.values()) m.dispose(); made.clear(); } };
  },
});

for (const { name, place } of KITS) PLACE.set(name, place);

// ---- the rig ----
const CARRIED = new Set(['cross', 'grip_high']), ROUND_IT = new Set(['base', 'column', 'crosshead']);
export const RIG = Object.freeze({
  channels: Object.freeze(Object.keys(RESTING)), placed: true, deferParts: true, precompile: true,
  prepareStep: () => BODY.prepareStep({ channels: { body: 1 } }),
  prepare(manifest) {
    if (manifest.project !== 'materialTest' || !manifest.source?.gaugeMm) throw new Error('Material tests tour: not the model of 2026-12-27.');
    return { parts: new Map(manifest.nodes.map((node) => [node.name, node.group])), groups: {} };
  },
  pose(state, { channels = {}, assets = null } = {}) { const c = { ...RESTING, ...channels }; return { channels: c, assets, wheel: 0, key: Object.values(c).join() }; },
  transform(state, pose, part) {
    const group = state.parts.get(part.name), c = pose.channels;
    if (!group) return PLACE.get(part.name)?.(pose) || HIDDEN;
    if (group === 'graph') return HIDDEN;
    if (group === 'film') return c.cover ? here(1, { position: step([0, 0, aside(c.cover)]) }) : HIDDEN;
    if (group === 'strip') return c.strip && c.there > 0 ? { ...strained(c), visible: true } : HIDDEN;
    if (ROUND_IT.has(part.name.split(':')[0]) && !c.machine) return HIDDEN;
    const [x, y, z] = part.position;
    return { position: CARRIED.has(group) ? [x, y, z + c.lift * S] : [x, y, z], quaternion: part.quaternion, visible: true };
  },
  carry(state, pose, group, point, name) {
    const own = state.parts.get(name) || group, c = pose.channels;
    if (CARRIED.has(own)) return [point[0], point[1], point[2] + c.lift * S];
    if (own === 'strip') { const { position, scale } = strained(c); return point.map((v, k) => v * scale[k] + position[k]); }
    return point;
  },
  points: {
    jaw: (state, pose) => toModel([0, JAW.high + pose.channels.lift, 0]), jawFrom: () => toModel([0, JAW.high, 0]),
    neck: (state, pose) => { const rows = filmAt(pose.channels.lift), mid = rows[Math.round(FILM_ROWS * FILM.middle)]; return toModel([0, JAW.low + mid[0], HALF * mid[1]]); },
    neckOut: (state, pose) => { const rows = filmAt(pose.channels.lift), mid = rows[Math.round(FILM_ROWS * FILM.middle)]; return toModel([0, JAW.low + mid[0], HALF * mid[1] + 17]); },
    strip: (state, pose) => toModel([0, along(pose.channels, JAW.low + 62), 0]),
    tip: (state, pose) => toModel([0, CELL_FOOT - NOSE.long + pose.channels.lift, 0]), blade: (state, pose) => toModel([pose.channels.head, TABLE, CLOTH.cut]),
  },
  procedural: Object.freeze(PARTS),
});
