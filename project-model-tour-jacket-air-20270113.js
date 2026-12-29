// The whole product in jA/Cket's tour (jacket-20270113): how the hoses go on, the clamps close, the strip and the heater's coil light up, the
// air goes through a hose into the jacket and the jacket fills a little. The parts themselves are the package's
// (tools/jacket-whole-20270113/); where they are is project-model-tour-jacket-whole-20270113.js. The marks of the air show its way only: not how
// fast it goes, how much, how warm it is or how evenly it spreads.
import { U, place, bars, along, PARTS, PLACE, AWAY, ease } from './project-model-tour-jacket-kit-20261224.js';
import { HEATER, OPENING, PIECES, hoseCurve, holdOn, layOn, heldSwell, swellNow } from './project-model-tour-jacket-whole-20270113.js';

const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const SIDES = { cold: 'cool', hot: 'warm' }, slots = (name, ...labels) => [name, ...labels.map((label) => `${name}: ${label}`)];
const clampNames = (side, end) => [`Clamp, ${SIDES[side]} side, ${end} end`], hoseName = (side) => `Hose, ${SIDES[side]} side`;
export const WHOLE = Object.freeze({
  shell: [...Object.keys(PIECES), 'Jacket trim'], hood: ['Jacket hood'], strips: ['Light strips'], straps: ['Backpack straps'], bag: [...slots('Backpack', 'bag'), ...slots('Backpack trim', 'webbing')],
  coolHose: [hoseName('cold')], coolClamps: ['bag', 'jacket'].flatMap((end) => clampNames('cold', end)), warmHose: [hoseName('hot')], warmClamps: ['bag', 'jacket'].flatMap((end) => clampNames('hot', end)),
  heater: ['Heater tube', 'Heater coil', 'Heater funnels', 'Heater fan frame', 'Heater fan rotor'], battery: slots('Battery', 'lid'),
});
export const WHOLE_NAMES = Object.freeze(Object.values(WHOLE).flat());
const known = new Set(WHOLE_NAMES);
export const isWhole = (name) => known.has(name);
// whole: 1 while the rest of the product is there; for either side: how far the hose stands off its two ends, mm, and out to the side (0 on, 1 away),
// how far open its clamps are at the bag and at the jacket (1 loose and slid back), how far its air has come, mm, and the size of its marks, and
// how far the jacket has filled from there; the strip's two lights; the coil's; the heater's fan, turns.
export const WHOLE_CHANNELS = Object.freeze(['whole', ...['cool', 'warm'].flatMap((side) => ['Port', 'Jacket', 'Away', 'ClampBag', 'ClampJacket', 'Run', 'Air', 'Fill'].map((name) => side + name)), 'blue', 'red', 'glow', 'heatFan']);

// ---- hoses and clamps ----
const REST = { cold: hoseCurve('cold'), hot: hoseCurve('hot') }, OUTWARDS = { cold: [-190, -25, 30], hot: [190, -25, 30] };
const stands = (c, side) => { const s = SIDES[side]; return { port: c[`${s}Port`], jacket: c[`${s}Jacket`], shift: OUTWARDS[side].map((v) => v * c[`${s}Away`]) }; };
const seated = ({ port, jacket, shift }) => !(port > 0) && !(jacket > 0) && !shift.some(Boolean);
const signed = (c, side) => { const { port, jacket, shift } = stands(c, side); return `${port.toFixed(2)},${jacket.toFixed(2)},${shift[0].toFixed(2)}`; };
const last = { cold: null, hot: null };
export function curveNow(c, side) {
  const key = signed(c, side), own = stands(c, side); if (seated(own)) return REST[side];
  if (last[side]?.key !== key) last[side] = { key, curve: hoseCurve(side, own) };
  return last[side].curve;
}
// the package's points and the CAD's, both ways
const back = (P, i, out, [x, y, z] = [0, 0, 0]) => { out[0] = (P[3 * i] + x) / U - 15; out[1] = (P[3 * i + 2] + z - 0.03) / U - 140; out[2] = 73 - (P[3 * i + 1] + y) / U; };
const toCad = (P, way = false, from = undefined) => { const out = new Float32Array(P.length), p = [0, 0, 0]; for (let i = 0; i < P.length / 3; i++) { if (way) { p[0] = P[3 * i]; p[1] = P[3 * i + 2]; p[2] = -P[3 * i + 1]; } else back(P, i, p, from); out.set(p, 3 * i); } return out; };
const putPoint = (a, i, x, y, z) => { a[3 * i] = (x + 15) * U; a[3 * i + 1] = (73 - z) * U; a[3 * i + 2] = (y + 140) * U + 0.03; };
const putWay = (a, i, x, y, z) => { a[3 * i] = x; a[3 * i + 1] = -z; a[3 * i + 2] = y; };
const hoseShape = (side) => { let held = null; return {
  changed: ({ channels: c }) => signed(c, side),
  write({ channels: c }, position, rest, normal) {
    if (seated(stands(c, side))) return false;
    held ||= holdOn(REST[side], toCad(rest.position), toCad(rest.normal, true));
    layOn(curveNow(c, side), held, position, normal, putPoint, putWay); return 'normals';
  } }; };
// A clamp sits 9 mm from its hose's end; loose it is 70 mm further back and a little wider.
const quaternionOf = ([x, y, z]) => { // from three axes, the columns of a turn
  const [a, b, c] = [x[0], y[1], z[2]], sum = a + b + c; let q;
  if (sum > 0) { const s = 2 * Math.sqrt(1 + sum); q = [(y[2] - z[1]) / s, (z[0] - x[2]) / s, (x[1] - y[0]) / s, s / 4]; }
  else if (a > b && a > c) { const s = 2 * Math.sqrt(1 + a - b - c); q = [s / 4, (y[0] + x[1]) / s, (z[0] + x[2]) / s, (y[2] - z[1]) / s]; }
  else if (b > c) { const s = 2 * Math.sqrt(1 + b - a - c); q = [(y[0] + x[1]) / s, s / 4, (z[1] + y[2]) / s, (z[0] - x[2]) / s]; }
  else { const s = 2 * Math.sqrt(1 + c - a - b); q = [(z[0] + x[2]) / s, (z[1] + y[2]) / s, s / 4, (x[1] - y[0]) / s]; }
  return q;
};
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const wayOut = ([x, y, z]) => [x, -z, y], seatOf = (curve, end, off) => { const k = Math.round((9 + off) / curve.length * curve.n); return curve.frames[end === 'bag' ? k : curve.n - k]; };
const turnAt = ({ t }) => { const u0 = add([0, 1, 0], t, -t[1]), l = Math.hypot(...u0), u = u0.map((v) => v / l); return quaternionOf([wayOut(u), wayOut(cross(t, u)), wayOut(t)]); };
const conjugate = ([x, y, z, w]) => [-x, -y, -z, w];
const CLAMP_OF = new Map(['cold', 'hot'].flatMap((side) => ['bag', 'jacket'].flatMap((end) => clampNames(side, end).map((name) => [name, { side, end, rest: turnAt(seatOf(REST[side], end, 0)) }]))));
export const CLAMP_BACK = 70;
function clampPlace({ side, end, rest }, c, part) {
  const open = c[`${SIDES[side]}Clamp${end === 'bag' ? 'Bag' : 'Jacket'}`], curve = curveNow(c, side);
  if (curve === REST[side] && !(open > 0)) return { position: part.position, quaternion: part.quaternion, visible: true };
  const f = seatOf(curve, end, CLAMP_BACK * open), k = 1 + 0.1 * ease(open * 1.6);
  return { position: place(f.o), quaternion: times(times(turnAt(f), conjugate(rest)), part.quaternion), scale: [k, k, k], visible: true };
}

// ---- the jacket filling ----
const fillShape = (name) => { const from = PIECES[name] && place(PIECES[name]); let held = null; return {
  changed: ({ channels: c }) => `${c.coolFill.toFixed(3)},${c.warmFill.toFixed(3)}`,
  write({ channels: c }, position, rest, normal) {
    const { coolFill: cold, warmFill: hot } = c; if (!(cold > 0) && !(hot > 0)) return false;
    held ||= heldSwell(toCad(rest.position, false, from));
    const P = rest.position, N = rest.normal;
    for (let i = 0, j = 0; j < P.length; i++, j += 3) {
      const d = swellNow(held, i, cold, hot), x = held[5 * i], y = -held[5 * i + 1], k = d * 0.03; // (as it fills its wrinkles soften: the light on it turns a part of the way to a smooth body's)
      position[j] = P[j] + x * d * U; position[j + 1] = P[j + 1] + y * d * U; position[j + 2] = P[j + 2];
      const facing = N[j] * x + N[j + 1] * y < 0 ? -k : k, a = N[j] * (1 - k) + x * facing, b = N[j + 1] * (1 - k) + y * facing, e = N[j + 2] * (1 - k), l = Math.hypot(a, b, e) || 1;
      normal[j] = a / l; normal[j + 1] = b / l; normal[j + 2] = e / l;
    }
    return 'normals';
  } }; };
export const RESHAPE = Object.freeze({ [hoseName('cold')]: hoseShape('cold'), [hoseName('hot')]: hoseShape('hot'), ...Object.fromEntries([...WHOLE.shell, ...WHOLE.straps].map((name) => [name, fillShape(name)])) });

// ---- the marks of the air ----
// Down the hose, a little off its middle; then round and up inside the jacket. Inside, a way is named by turns round the jacket's own upright
// (degrees from the middle of the back, positive towards the opening the air comes in by, 180 the zip) and heights, mm.
const AIR = { color: '#5d7484', metalness: 0, roughness: 0.8, transparent: true }, LONG = 50, EVERY = 104; // (see-through, so that they are drawn after the jacket's milky wall and seen through it)
const THERE = { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true, opacity: 0.8 };
const inside = (s, g, y, k = 1) => [-s * 168 * k * Math.sin(g * Math.PI / 180), y, -172 + 104 * k * Math.cos(g * Math.PI / 180)];
const soft = (points, step = 14) => { // a smooth line through its points
  const out = [];
  for (let i = 0; i < points.length - 1; i++) {
    const p = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]], n = Math.max(2, Math.round(Math.hypot(...add(p[2], p[1], -1)) / step));
    for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1, 2].map((c) => 0.5 * (2 * p[1][c] + (p[2][c] - p[0][c]) * t + (2 * p[0][c] - 5 * p[1][c] + 4 * p[2][c] - p[3][c]) * t * t + (3 * p[1][c] - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t))); }
  }
  return [...out, points.at(-1)];
};
const WAYS = (s) => [
  [[70, -150], [84, 0], [84, 120], 'arm'], [[72, -190], [84, -70], [82, 60], 'arm'],
  [[78, -205], [115, -170], [150, -110], [178, -30], [205, 60]], [[76, -180], [105, -110], [135, 0], [158, 110], [170, 215]], [[80, -225], [120, -225], [165, -215], [205, -190], [240, -140]],
  [[66, -160], [92, -60], [112, 60], [126, 190]], [[74, -215], [112, -205], [152, -165], [192, -100], [226, -20]],
  [[48, -170], [30, -80], [18, 30], [8, 160]], [[44, -190], [14, -140], [-16, -60], [-40, 40]], [[52, -150], [56, -40], [52, 80], [40, 200]],
].map((way) => way.flatMap((stop) => (stop === 'arm' ? [[-s * 176, 168, -172], [-s * 214, 128, -174], [-s * 262, 30, -178], [-s * 296, -80, -210], [-s * 316, -180, -248]] : [inside(s, ...stop)])));
function airOf(side) {
  const s = side === 'cold' ? 1 : -1, name = SIDES[side], curve = REST[side], spots = [[0, 0], [25, 8], [-21, 17], [6, -27], [-13, -19]];
  const first = side === 'hot' ? HEATER.at.map((v, k) => v - (k === 0 ? 132 : 0)) : null;
  const lines = spots.map(([a, b], j) => {
    const down = curve.frames.filter((f, k) => k % 5 === 0 || k === curve.n).map((f) => f.o.map((v, k) => v + f.u[k] * a + f.v[k] * b));
    return { path: [...(first ? [[first[0], first[1] + 0.55 * b, first[2] + 0.55 * a], [HEATER.at[0] + 74, first[1] + 0.55 * b, first[2] + 0.55 * a]] : []), ...down], from: 0, phase: j * 0.381 % 1 };
  });
  const lead = Math.min(...lines.map(({ path }) => along(path).length)), o = OPENING[side].at, into = OPENING[side].out.map((v) => -v);
  const spread = WAYS(s).map((way, j) => { const g = j / 10 * 2 * Math.PI, rim = [0, Math.sin(g) * 26, 0].map((v, k) => v + (k === 1 ? 0 : cross(into, [0, 1, 0])[k] * Math.cos(g) * 26)); return { path: soft([add(o, rim), add(add(o, into, 26), rim, 1.05), ...way]), from: lead, phase: j * 0.618 % 1 }; });
  bars(`Air, ${name} side of the product`, {
    material: AIR, sides: 6, shadow: false, where: () => THERE, key: ({ channels: c }) => `${c[`${name}Run`].toFixed(1)},${c[`${name}Air`].toFixed(3)}`, shown: ({ channels: c }) => c.whole > 0 && c[`${name}Air`] > 0.001 && c[`${name}Run`] > 1,
    items: [...lines, ...spread].flatMap(({ path, from, phase }) => {
      const L = along(path).length, round = L + LONG, count = Math.max(1, Math.round(round / EVERY));
      return Array.from({ length: count }, (unused, j) => ({ path, radius: 2.5, rings: 14, taper: 7, window: ({ channels: c }) => {
        const come = c[`${name}Run`] - from, head = (((come + (j / count + phase) * round) % round) + round) % round;
        return head > come || come <= 0 ? null : [head - LONG, head, c[`${name}Air`] * clamp((round - head) / 150, 0.02)]; // (thinning out towards the way's end: where the air goes from there is not shown)
      } }));
    }),
  });
}
airOf('cold'); airOf('hot');

// ---- lights: the strip on the jacket and the heater's coil, the package's own parts over again, lit ----
const lit = (name, of, color, channel) => { PARTS.push({ name, group: name, body: { of }, material: { color, basic: true, transparent: true, offset: 2, toneMapped: false }, shadow: false }); PLACE.set(name, ({ channels: c }) => (c.whole > 0 && c[channel] > 0.001 ? { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: true, opacity: c[channel] } : null)); };
lit('Light strips, blue', 'Light strips', '#1d74ff', 'blue'); lit('Light strips, red', 'Light strips', '#e2281c', 'red');
lit('Heater coil, hot', 'Heater coil', '#ff5b1c', 'glow');

const spin = (turns) => { const s = Math.sin(Math.PI * turns); return [0, 0, s, Math.cos(Math.PI * turns)]; };
export function wholePlace(part, { channels: c }) {
  if (!(c.whole > 0)) return AWAY;
  const held = CLAMP_OF.get(part.name); if (held) return clampPlace(held, c, part);
  if (part.name === 'Heater fan rotor') return { position: part.position, quaternion: times(part.quaternion, spin(c.heatFan)), visible: true };
  return { position: part.position, quaternion: part.quaternion, visible: true };
}
