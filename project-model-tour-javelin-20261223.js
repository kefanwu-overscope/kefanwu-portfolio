// The Javelin's model tour (seven-tours-20261223), on the shared engine (project-model-tour-20261221.js) and renderer.
// Two chapters: Design (what the aircraft has to do, how it is meant to be flown, how it got its rear stabilizers, its shape, what is inside, its
// propellers) and Fabrication (printed shell, carbon tubes, assembly, the motors' bench test).
//
// The aircraft has not flown. Nothing here shows it flying: it turns in place on the empty white page under the word "Intended", without
// ground, sky or speed, and on the bench stand only the bare motors turn. Moving air is drawn in one place only: the ground test of the first
// prototype, a bare printed shape held on a stick out of a car's sunroof (project-model-tour-javelin-prototype-20270116.js). Words on stage are the page's own,
// each with the field it is read from. What is recorded, read from photographs, or schematic: tools/model-tour/README.md, "The Javelin's tour".
//
// It poses the package assets/studio-motion/javelin-20261223/ through its own rig (project-model-tour-javelin-rig-20261223.js, the file its
// clearance sweep uses), and adds small parts of its own: a slice of a wing, the strap while it is being closed, two soft shadows, the propellers it compares.
import { ONBOARD, QUARTERS, TURNS, UNITS_PER_MM, createJavelinRig } from './project-model-tour-javelin-rig-20261223.js';
import { arcPoints } from './project-model-tour-toolkit-20261223.js';
import { APART, GOAL_SPEED, GUTTER, HEADROOM, HIGH, MACH_LIMIT, REACH, SHOWN as SHOWN_PROPS, TURN, across, fails, propellerMesh, sizeText, tools as toolkit } from './project-model-tour-javelin-props-20261225.js';
import { CHANNELS as TEST_CHANNELS, PARTS as TEST_PARTS, ROOF, STICK, WINGS as PROTO_WINGS, partAt as testPart } from './project-model-tour-javelin-prototype-20270116.js';
export { SCREENED } from './project-model-tour-javelin-props-20261225.js';

export const MM = UNITS_PER_MM, AXIS = 0.7871454358100891;
// A place in millimetres from the middle of the body's axis (x back, y starboard, z up), and lengths, in the model's units.
const at = (x, y, z) => [x * MM, y * MM, AXIS + z * MM], mm = (...values) => values.map((n) => n * MM);
const DEG = Math.PI / 180, D = Math.SQRT1_2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
// (a phone or a tablet held upright: its stage is narrow; read once, when the page loads)
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;
// (a tablet held upright, whose stage is as high as it is wide: the opened aircraft needs a little more room at its sides there)
const SIDES = typeof matchMedia === 'function' && matchMedia('(orientation: portrait) and (min-width: 600px)').matches ? 1.13 : 1.04;

// ---- Turning ----
const about = (axis, degrees) => { const a = degrees * DEG / 2, k = Math.sin(a); return [axis[0] * k, axis[1] * k, axis[2] * k, Math.cos(a)]; };
const times = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
const back = ([x, y, z, w]) => [-x, -y, -z, w];
const turned = ([x, y, z, w], [a, b, c]) => { const tx = 2 * (y * c - z * b), ty = 2 * (z * a - x * c), tz = 2 * (x * b - y * a); return [a + w * tx + y * tz - z * ty, b + w * ty + z * tx - x * tz, c + w * tz + x * ty - y * tx]; };
const add = (a, b) => a.map((v, k) => v + b[k]), less = (a, b) => a.map((v, k) => v - b[k]);
const between = (a, b, k) => { const d = a.reduce((s, v, i) => s + v * b[i], 0), q = a.map((v, i) => mix(v, d < 0 ? -b[i] : b[i], k)), l = Math.hypot(...q); return q.map((v) => v / l); };

// ---- The parts, by the package's node names ----
const NOSE = ['nose', 'nose_inside'], BAY = ['battery_base', 'battery_retainer'], COVER = ['cover', 'cover_inside', 'cover_joint'];
const COVER_SCREWS = [1, 2, 3, 4, 5, 6].map((k) => `cover_screw_${k}`), TAIL = ['tail', 'tail_inside', 'tail_deep'], TAIL_SCREWS = [1, 2, 3, 4].map((k) => `tail_screw_${k}`);
const PACKS = [1, 2].flatMap((k) => [`pack_${k}`, `pack_ends_${k}`, `pack_lead_red_${k}`, `pack_lead_black_${k}`, `pack_plug_${k}`]).concat(ONBOARD.packs, ONBOARD.joined);
const BOARDS = ['flight_controller', 'flight_controller_parts', 'flight_controller_sockets', 'flight_controller_metal', 'gnss_board', 'gnss_block', 'gnss_patch', 'gnss_socket', 'airspeed_board', 'airspeed_sensor', 'airspeed_pins', ...ONBOARD.bay];
const CAMERA = ['camera', 'camera_bore', 'camera_glass'], PITOT = ['pitot_tube', 'pitot_tip', 'pitot_mount'], RADIO = ['transmitter', 'transmitter_connector', 'antenna_stub', 'antenna_head', ...ONBOARD.tail], SHADES = ['vent_shades', 'vent_shades_back'];
const of = (kinds, quarters = QUARTERS) => quarters.flatMap((q) => kinds.map((kind) => (kind.includes('*') ? kind.replace('*', q) : `${kind}_${q}`)));
const wing = (q) => of(['wing', 'wing_inside', 'wing_joints'], q), tubes = (q) => of(['tube_*_1', 'tube_*_2'], q), leads = (q) => of(['leads', 'lead_sleeve', 'cable_tie'], q), controllers = (q) => of(ONBOARD.controller, q);
const motor = (q) => of(['motor_base', 'motor_foot', 'stator', 'windings', 'insulators', 'motor_screws', 'bell', 'bell_face', 'bell_cuts', 'shaft'], q), propeller = (q) => of(['propeller', 'washer', 'nut'], q);
const STRAP = ['strap', 'strap_across', 'strap_nap', 'strap_stitches', 'strap_ring'];
const FRONT = [...NOSE, ...BAY, ...COVER, ...COVER_SCREWS, ...BOARDS, ...CAMERA, ...PITOT, ...SHADES, ...PACKS], REAR = [...TAIL, ...TAIL_SCREWS, ...RADIO];
const BARE = [...FRONT, ...REAR, ...wing(), ...tubes(), ...controllers(), ...motor(), ...leads()];
export const AIRCRAFT = Object.freeze([...BARE, ...propeller()]);
export const BENCH = Object.freeze(['stand', ...STRAP, 'jig', 'jig_tube']);
// The one wing quarter the tube beat works on.
// What a pale copy of the whole aircraft is drawn from: its outside only.
const OUTSIDE = ['nose', 'cover', 'tail', ...PITOT, 'antenna_head', ...of(['wing', 'motor_base', 'stator', 'bell', 'bell_face', 'propeller', 'nut'])];
const ONE = ['bottom_left'];

// ---- The strap while it is closed ----
// The way the webbing lies, once closed: up from the ring on the port side, down under the saddle, up on starboard and over the top to the ring
// again; [y, z] in mm, every 6 mm (the package's own strap, tools/javelin-20261223/parts.mjs, strapLine). Its free end stands up from the last
// place it lies on and is laid down over the body.
const WAY = [[-41.7, 1.2], [-41.5, -4.8], [-41.2, -10.8], [-40.8, -16.8], [-40.5, -22.8], [-40.1, -28.8], [-39.7, -34.8], [-39, -40.8], [-36.3, -46.1], [-31.8, -49.9], [-26.7, -53.1], [-21.6, -56.4], [-16.2, -58.8], [-10.2, -59.1], [-4.2, -59.1], [1.9, -59.1], [7.9, -59.1], [13.9, -59.1],
  [19.6, -57.5], [24.7, -54.4], [29.8, -51.2], [34.8, -47.8], [38.3, -42.9], [39.6, -37.1], [40, -31.1], [40.3, -25.1], [40.7, -19.1], [41, -13.1], [41.4, -7.1], [41.7, -1.1], [41.5, 4.9], [40.3, 10.8], [38.4, 16.5], [35.6, 21.8], [32.1, 26.7], [27.9, 31], [23.2, 34.7], [18, 37.7], [12.4, 39.9], [6.5, 41.2], [0.5, 41.7],
  [-4.3, 41.5], [-10.2, 40.5], [-15.9, 38.6], [-21.3, 35.9], [-26.2, 32.5], [-30.6, 28.4], [-34.3, 23.7], [-37.4, 18.6], [-39.7, 13], [-41.1, 7.2], [-41.6, 2.4]];
const WEB = { half: 10.5, inner: 0.1, outer: 1.18, steps: 3 };
const LAID = WAY.flatMap((p, i) => (i + 1 < WAY.length ? Array.from({ length: WEB.steps }, (unused, k) => { // (a smooth curve through the points)
  const [a, b, c, d] = [WAY[Math.max(0, i - 1)], p, WAY[i + 1], WAY[Math.min(WAY.length - 1, i + 2)]], u = k / WEB.steps, u2 = u * u, u3 = u2 * u;
  return [0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u3));
}) : [p]));
const RISES = 29 * WEB.steps; // where, on starboard, it comes up off the stand
const LONG = LAID.length;
// Where the webbing is while it lies down as far as `closed` (0 stands up from the stand, 1 laid all the way): [y, z, normal y, normal z].
export function strapAt(closed) {
  const lies = RISES + closed * (LONG - 1 - RISES), out = [];
  const point = (s) => { const i = Math.min(LONG - 2, Math.floor(s)), k = s - i; return [mix(LAID[i][0], LAID[i + 1][0], k), mix(LAID[i][1], LAID[i + 1][1], k)]; };
  const way = (s) => { const a = point(Math.max(0, s - 0.6)), b = point(Math.min(LONG - 1.0001, s + 0.6)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const from = point(lies), heading = way(lies), step = 2.02; let angle = Math.atan2(heading[1], heading[0]), y = from[0], z = from[1], last = lies;
  for (let i = 0; i < LONG; i++) {
    if (i <= lies) { const [y0, z0] = LAID[i], [a, b] = way(i); out.push([y0, z0, b, -a]); continue; }
    // (free: it goes on the way it lay, bowed a little outward by its own weight)
    const go = (i - last) * step; angle -= go * 0.0032 * (1 - closed); y += Math.cos(angle) * go; z += Math.sin(angle) * go; last = i;
    out.push([y, z, Math.sin(angle), -Math.cos(angle)]);
  }
  return out;
}
const strapX = (i) => 33.5 - 0.1 * LAID[i][1];
const STRAP_INDEX = (() => { const out = []; for (let i = 0; i + 1 < LONG; i++) for (let k = 0; k < 4; k++) { const a = i * 8 + 2 * k, b = a + 1, c = a + 8, d = b + 8; out.push(a, b, d, a, d, c); } const e = (LONG - 1) * 8; for (const [o, s] of [[0, 1], [e, 0]]) { const [p, q, r, t] = [o, o + 2, o + 4, o + 6]; out.push(...(s ? [p, r, q, p, t, r] : [p, q, r, p, r, t])); } return Uint32Array.from(out); })();
const STRAP_PART = {
  name: 'strap_closing', group: 'strap_closing', vertices: LONG * 8, index: () => STRAP_INDEX, material: { like: 'strap_across' },
  changed: (pose) => pose.channels.strap || 0,
  positions(pose, array) {
    strapAt(clamp(pose.channels.strap || 0)).forEach(([y, z, ny, nz], i) => {
      const x = strapX(i), low = WEB.inner, high = WEB.outer, w = WEB.half;
      // (four corners, each twice, so that its edges stay sharp)
      const corner = [[x - w, high], [x + w, high], [x + w, low], [x - w, low]].map(([a, h]) => at(a, y + ny * h, z + nz * h));
      for (let k = 0; k < 4; k++) { array.set(corner[k], (i * 8 + 2 * k) * 3); array.set(corner[(k + 1) % 4], (i * 8 + 2 * k + 1) * 3); }
    });
  },
};

// ---- A slice of a wing ----
// Its outline is the wing's own at 61 to 67 mm out along the span, read off the package: half its thickness (mm) at each place along the chord.
const HALF = [[0, 0], [0.09, 0.14], [0.17, 0.37], [0.3, 0.58], [0.5, 0.78], [1.34, 1.28], [2.88, 1.97], [4.71, 2.47], [7.81, 3.01], [11.81, 3.29], [18, 3.34], [28.16, 3.1], [35, 2.79], [42.17, 2.3], [53, 1.55], [64.59, 0.68], [75.2, 0.02]];
export const SLICE = { span: [61, 67], front: 57.35, back: [134.6, 133.1], holes: [[69.3, 1.65], [77.3, 1.65]], slot: [80.9, 88.8, 1.45] };
const halfAt = (u) => { let i = 0; while (i < HALF.length - 2 && HALF[i + 1][0] < u) i++; const [a, b] = [HALF[i], HALF[i + 1]]; return mix(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]))); };
const openAt = (x) => { for (const [c, r] of SLICE.holes) if (Math.abs(x - c) < r) return Math.sqrt(r * r - (x - c) ** 2); const [a, b, h] = SLICE.slot; if (x > a && x < b) { const e = Math.min(x - a, b - x); return e < h ? Math.sqrt(h * h - (h - e) ** 2) : h; } return 0; };
// (local: x along the chord from the slice's middle, y out of its face, z through its thickness)
const MIDDLE = (SLICE.front + (SLICE.back[0] + SLICE.back[1]) / 2) / 2;
function sliceMesh() {
  const xs = new Set(); for (const [u] of HALF) xs.add(u / 75.2);
  const chord = SLICE.back[0] - SLICE.front; for (let i = 0; i <= 44; i++) xs.add(((1 - Math.cos(Math.PI * i / 44)) / 2) ** 1.0);
  for (const [c, r] of SLICE.holes) for (let i = 0; i <= 16; i++) xs.add((c - r * Math.cos(Math.PI * i / 16) - SLICE.front) / chord);
  for (const x of [SLICE.slot[0], SLICE.slot[1]]) for (let i = 0; i <= 8; i++) xs.add((x + (x === SLICE.slot[0] ? 1 : -1) * SLICE.slot[2] * (1 - Math.cos(Math.PI / 2 * i / 8)) - SLICE.front) / chord);
  const u = [...xs].filter((v) => v >= 0 && v <= 1).sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 1e-5);
  const position = [], color = [], index = [], cut = [0.115, 0.12, 0.13], skin = [0.021, 0.022, 0.024], wall = [0.04, 0.042, 0.046];
  const put = (points, tone) => { const base = position.length / 3; for (const p of points) { position.push(...p); color.push(...tone); } index.push(base, base + 1, base + 2, base, base + 2, base + 3); };
  const ends = [0, 1].map((e) => { const long = SLICE.back[e] - SLICE.front, y = (e ? 1 : -1) * (SLICE.span[1] - SLICE.span[0]) / 2; return u.map((v) => { const x = SLICE.front + v * chord, outer = halfAt(v * 75.2); return { x: SLICE.front + v * long - MIDDLE, y, outer, inner: Math.min(outer - 0.02, openAt(x)) }; }); });
  for (let i = 0; i + 1 < u.length; i++) for (const g of [-1, 1]) {
    for (const e of [0, 1]) { const a = ends[e][i], b = ends[e][i + 1], q = [[a.x, a.y, g * Math.max(0, a.inner)], [b.x, b.y, g * Math.max(0, b.inner)], [b.x, b.y, g * b.outer], [a.x, a.y, g * a.outer]]; put((e ? 1 : -1) * g > 0 ? [...q].reverse() : q, cut); }
    for (const [key, tone, side] of [['outer', skin, 1], ['inner', wall, -1]]) { const [a, b, c, d] = [ends[0][i], ends[0][i + 1], ends[1][i + 1], ends[1][i]]; if (key === 'inner' && !(a.inner > 0 && b.inner > 0)) continue; const q = [a, b, c, d].map((p) => [p.x, p.y, g * p[key]]); put(g * side > 0 ? q : [...q].reverse(), tone); }
  }
  // (the skin smooth along the chord: shared corners would round the cut's edge, so its normals are the outline's own)
  return { position: Float32Array.from(position.map((v) => v * MM)), index: Uint32Array.from(index), color: Float32Array.from(color) };
}
const SPAN_OUT = [0, -D, -D], FACE_UP = [0, -D, D]; // the port lower wing: out along its span, and out of its upper face
const OUT_OF = 46, BEHIND = 74; // mm the slice comes out of the wing's face, and back past its trailing edge
// The slice's rest in the wing: its chord along x, its face out along the span, its thickness across the wing.
const fromAxes = (x, y, z) => { const m = [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]], t = m[0] + m[4] + m[8]; // (columns x, y, z)
  if (t > 0) { const s = 0.5 / Math.sqrt(t + 1); return [(m[7] - m[5]) * s, (m[2] - m[6]) * s, (m[3] - m[1]) * s, 0.25 / s]; }
  if (m[0] > m[4] && m[0] > m[8]) { const s = 2 * Math.sqrt(1 + m[0] - m[4] - m[8]); return [0.25 * s, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s]; }
  if (m[4] > m[8]) { const s = 2 * Math.sqrt(1 + m[4] - m[0] - m[8]); return [(m[1] + m[3]) / s, 0.25 * s, (m[5] + m[7]) / s, (m[2] - m[6]) / s]; }
  const s = 2 * Math.sqrt(1 + m[8] - m[0] - m[4]); return [(m[2] + m[6]) / s, (m[5] + m[7]) / s, 0.25 * s, (m[3] - m[1]) / s]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const IN_WING = fromAxes([1, 0, 0], SPAN_OUT, cross([1, 0, 0], SPAN_OUT));

// ---- Two soft shadows: where the stand and the jig rest on the white page (no table is drawn) ----
const FLOOR = -127;
function shadowMesh([x0, x1, y0, y1], { soft = 30, dark = 0.34, open = null } = {}) {
  const n = 56, position = [], color = [], index = [], [a0, a1, b0, b1] = [x0 - soft, x1 + soft, y0 - soft, y1 + soft];
  const inside = (x, y, [p0, p1, q0, q1]) => { const dx = Math.max(p0 - x, 0, x - p1), dy = Math.max(q0 - y, 0, y - q1); return dx || dy ? Math.hypot(dx, dy) : -Math.min(x - p0, p1 - x, y - q0, q1 - y); };
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) {
    const x = mix(a0, a1, i / n), y = mix(b0, b1, j / n); let k = 1 - smooth((inside(x, y, [x0, x1, y0, y1]) + 0.35 * soft) / (1.3 * soft));
    if (open) k *= 1 - 0.55 * (1 - smooth((inside(x, y, open) + 12) / 14));
    position.push(...at(x, y, FLOOR - 0.35)); color.push(0.07, 0.075, 0.085, dark * k);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; index.push(a, b, b + 1, a, b + 1, a + 1); }
  return { position: Float32Array.from(position), index: Uint32Array.from(index), color: Float32Array.from(color), colorSize: 4 };
}
const GROUND = { color: '#ffffff', basic: true, transparent: true, vertexColors: true, toneMapped: false };
// (the row of propellers in the propeller step)
export const CANDIDATES = Object.freeze(SHOWN_PROPS.map(([d, p]) => `candidate_${d}x${p}`));
function candidateMesh([d, p]) { const made = propellerMesh(d, p); return { position: Float32Array.from(made.p.flat().map((v) => v * MM)), index: Uint32Array.from(made.t.flat()) }; }
const PROCEDURAL = Object.freeze([
  ...CANDIDATES.map((name, k) => ({ name, group: name, build: () => candidateMesh(SHOWN_PROPS[k]), material: { like: 'propeller_top_left' } })),
  STRAP_PART,
  ...TEST_PARTS,
  { name: 'wing_slice', group: 'wing_slice', build: sliceMesh, material: { color: '#ffffff', vertexColors: true, roughness: 0.62, side: 'double' } },
  { name: 'stand_shadow', group: 'stand_shadow', shadow: false, renderOrder: -2, build: () => shadowMesh([-34, 107, -77, 77], { open: [-14, 88, -50, 50] }), material: GROUND },
  { name: 'jig_shadow', group: 'jig_shadow', shadow: false, renderOrder: -2, build: () => shadowMesh([-122, -68, -55, -25], { soft: 14, dark: 0.36 }), material: GROUND },
]);
const OWN = new Set(PROCEDURAL.map(({ name }) => name)), OF_TEST = new Set(TEST_PARTS.map(({ name }) => name));

// ---- The rig ----
// 0: aircraft; 2: nose (hidden until the comparison ends); 2.5: nose and jig; 3: jig and wing quarter.
const set = (...lists) => new Set(lists.flat()), SHOWN = { 2: set(NOSE), 2.5: set(NOSE, 'jig', 'jig_tube'), 3: set('jig', 'jig_tube', wing(ONE), tubes(ONE)) };
const IS = { propeller: set(propeller()), leads: set(leads()), shades: set(SHADES), strap: set(STRAP), motor: set(motor()) };
// The body turns about its own middle.
export const CENTRE = at(-7, 0, 0);
export const attitude = ({ pitch = 0, yaw = 0, roll = 0 }) => times(times(about([0, 0, 1], yaw), about([0, 1, 0], pitch)), about([1, 0, 0], roll));
const AWAY = Object.freeze({ position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: false });
const CHANNELS = Object.freeze(['shown', 'pitch', 'yaw', 'roll', 'spin', 'top', 'right', 'pair', 'screws', 'cover', 'nose', 'tail_screws', 'tail', 'quarters', 'packs', 'nuts', 'propellers', 'props', 'motor_screws', 'motors', 'leads', 'tubes', 'shades',
  'stand', 'strap', 'tied', 'ground', 'jig', 'feed', 'slice', 'face', 'push_top_left', 'push_bottom_left', 'push_bottom_right', 'push_top_right', 'candidates', ...TEST_CHANNELS]);
// Rotors: the shared turn, and what the faster pair turns beyond it. Neighbours turn opposite ways.
export const PAIRS = Object.freeze({ top: ['top_left', 'top_right'], right: ['top_right', 'bottom_right'], pair: ['top_left', 'bottom_right'] });
export const spinOf = (c, q) => TURNS[q] * ((c.spin || 0) + Object.keys(PAIRS).reduce((sum, name) => sum + (PAIRS[name].includes(q) ? c[name] || 0 : 0), 0));
// (The four quarters always move together: they lock into each other, and one alone would cut into its neighbours.)
export const rigChannels = (c) => ({
  screws: c.screws, cover: c.cover, nose: c.nose, tail_screws: c.tail_screws, tail: c.tail, packs: c.packs, nuts: c.nuts, propellers: c.propellers, motor_screws: c.motor_screws, motors: c.motors,
  quarters: c.quarters, tubes: c.tubes, spin: Object.fromEntries(QUARTERS.map((q) => [q, spinOf(c, q)])),
  bench: (c.stand ?? 1) < 1, stand: c.stand ?? 1, strap: (c.tied || 0) > 0, jig: (c.shown === 2.5 || c.shown === 3) && (c.jig || 0) > 0, feed: c.feed,
});
const JIG_BY = 45; // mm the jig stands further aft than in the package: one look takes in the jig and the wing quarter that follows it
export const RIG = Object.freeze({
  // shown: see SHOWN; pitch, yaw, roll: the whole aircraft about its own middle, degrees (nose up, nose to port, starboard side down... each about its axis);
  // spin, top, right, pair: rotors (spinOf); props: 1 while the propellers and their nuts are on the page; leads, shades: 1 shown; stand: 1 away, 0 under the
  // body; strap: 0 open to 1 laid round; tied: 1 the finished strap, with its ring and stitching; ground: the stand's shadow;
  // slice, face: the wing slice out of the wing, and turned to the reader; push_*: the thrust arrows; candidates: the row of propellers, 0 away, turned to its rest at 1; proto to swing: the first prototype and its test (partAt there).
  // (the parts' shaders, and those of their fading copies, compiled between the first frames: the first part to fade, the aircraft round the one wing,
  // held the picture for 0.7 s)
  deferParts: true, precompile: true,
  channels: CHANNELS,
  prepare(manifest) {
    if (manifest.project !== 'javelin') throw new Error('Javelin tour: not the Javelin.');
    const rig = createJavelinRig(manifest.nodes);
    for (const name of [...AIRCRAFT, ...BENCH]) if (!rig.nodes.has(name)) throw new Error(`Javelin tour: part ${name} missing.`);
    const first = new Map(); for (const node of manifest.nodes) if (!first.has(node.group)) first.set(node.group, node.name);
    // (its wings are the package's own meshes, each kept about its own place)
    return { groups: {}, rig, first, wings: Object.fromEntries(PROTO_WINGS.map((name) => [name, rig.nodes.get(name.replace('proto_', ''))])) };
  },
  pose(state, { channels = {}, t = 0 } = {}) {
    const c = channels, body = attitude(c);
    return { channels: c, t, wheel: 0, own: rigChannels(c), body, level: !c.pitch && !c.yaw && !c.roll, key: CHANNELS.map((name) => c[name] || 0).join() };
  },
  transform(state, pose, part) {
    const { channels: c } = pose, { name } = part;
    if (OF_TEST.has(name)) return testPart(name, c, state.wings);
    if (OWN.has(name)) return ownPart(name, c);
    const shown = SHOWN[c.shown || 0]; if (shown && !shown.has(name)) return AWAY;
    if (IS.propeller.has(name) && !shown && !((c.props ?? 1) > 0)) return AWAY;
    if (IS.leads.has(name) && !((c.leads ?? 1) > 0)) return AWAY;
    if (IS.shades.has(name) && !((c.shades ?? 1) > 0)) return AWAY;
    const next = state.rig.pose(name, pose.own); if (!next || !next.visible) return AWAY;
    if (name === 'jig' || name === 'jig_tube') return { ...next, position: add(next.position, mm(JIG_BY, 0, 0)) };
    if (pose.level || name === 'stand' || IS.strap.has(name)) return next;
    return { position: add(turned(pose.body, less(next.position, CENTRE)), CENTRE), quaternion: times(pose.body, next.quaternion), visible: true };
  },
  carry(state, pose, group, point, name) {
    if (OWN.has(name) || OWN.has(group)) { const own = ownPart(name || group, pose.channels), rest = ownPart(name || group, REST_OWN); return add(turned(times(own.quaternion, back(rest.quaternion)), less(point, rest.position)), own.position); }
    const node = state.rig.nodes.get(name) ? name : state.first.get(group); if (!node) return point;
    // Camera fits and label placement carry hundreds of points per node. The
    // forced-visible transform is the same for all of them within this pose.
    const cache = pose.carryTransforms ??= new Map();
    let move = cache.get(node);
    if (!move) {
      const rest = state.rig.nodes.get(node);
      const next = RIG.transform(state, { ...pose, channels: { ...pose.channels, shown: 0, props: 1, leads: 1, shades: 1 } }, { name: node });
      const now = next.visible ? next : rest;
      move = { from: rest.position, rotation: times(now.quaternion, back(rest.quaternion)), to: now.position };
      cache.set(node, move);
    }
    // Apply turned(rotation, point - from) + to without the two temporary
    // vectors and per-point array callbacks in this inner loop.
    const { from, rotation: q, to } = move;
    const a = point[0] - from[0], b = point[1] - from[1], c = point[2] - from[2];
    const tx = 2 * (q[1] * c - q[2] * b), ty = 2 * (q[2] * a - q[0] * c), tz = 2 * (q[0] * b - q[1] * a);
    return [a + q[3] * tx + q[1] * tz - q[2] * ty + to[0], b + q[3] * ty + q[2] * tx - q[0] * tz + to[1], c + q[3] * tz + q[0] * ty - q[1] * tx + to[2]];
  },
  points: {}, placed: true,
  unframed: Object.freeze([...OWN]),
  procedural: PROCEDURAL,
});
const REST_OWN = { slice: 0, face: 0 }, NEAR = 0.34; // (how far below the stand is when its strap comes into sight)
function ownPart(name, c) {
  if (OF_TEST.has(name)) return testPart(name, c);
  if (CANDIDATES.includes(name)) return candidatePart(name, c);
  if (name === 'strap_closing') return { position: mm(0, 0, -130 * (c.stand ?? 1)), quaternion: [0, 0, 0, 1], visible: (c.stand ?? 1) < NEAR && !((c.tied || 0) >= 1), opacity: 1 - smooth(((c.stand ?? 1) - 0.08) / (NEAR - 0.08)) };
  if (name === 'stand_shadow') return { position: [0, 0, 0], quaternion: [0, 0, 0, 1], visible: (c.ground || 0) > 0, opacity: c.ground || 0 };
  if (name === 'jig_shadow') { const on = c.shown === 2.5 || c.shown === 3 ? c.jig || 0 : 0; return { position: mm(JIG_BY, 0, 0), quaternion: [0, 0, 0, 1], visible: on > 0, opacity: on }; }
  const out = c.slice || 0, away = OUT_OF * out, middle = (SLICE.span[0] + SLICE.span[1]) / 2;
  return { position: at(MIDDLE + BEHIND * out, middle * SPAN_OUT[1] + away * FACE_UP[1], middle * SPAN_OUT[2] + away * FACE_UP[2]), quaternion: between(IN_WING, TO_READER, c.face || 0), visible: out > 0.0005 };
}

// ---- The tour. Times are seconds from each beat's start. ----
const text = (value, source) => Object.freeze({ text: value, source });
const PAGE = 'caseStudyData.javelin', FIRST = 'caseStudySupplements.javelin.sections[5]', DATA = 'projectData.javelin', MORE = 'caseStudySupplements.javelin';
// A view from az degrees round the body (0 from ahead of the nose, -90 from its port side, the nose to the left) and el degrees up.
export const view = (az, el) => ({ dir: [-Math.cos(el * DEG) * Math.cos(az * DEG), Math.cos(el * DEG) * Math.sin(az * DEG), Math.sin(el * DEG)] });
// The slice turned to the reader: its cut face towards the shape beat's view, its chord level, its nose to the left.
const SHAPE_VIEW = view(-58, 24);
const TO_READER = (() => { const y = SHAPE_VIEW.dir, side = cross([0, 0, 1], y), l = Math.hypot(...side), x = side.map((v) => v / l); return fromAxes(x, y, cross(x, y)); })();
// Every channel keeps its last value to the end of its beat (between two beats' keys the engine goes on from one to the other).
const kept = (duration, channels) => Object.fromEntries(Object.entries(channels).map(([name, keys]) => [name, keys.at(-1)[0] < duration - 0.001 ? [...keys, [duration - 0.0005, keys.at(-1)[1]]] : keys]));
const HOME = Object.freeze(Object.fromEntries(CHANNELS.map((name) => [name, [[0, ['props', 'leads', 'shades', 'stand'].includes(name) ? 1 : 0]]])));
const channels = (duration, own) => kept(duration, { ...HOME, ...own }), light = kept;
// The shop's light: the softbox whole and the page's own lights at their full strength; and the page's own.
const SHOP = Object.freeze({ softbox: [[0, 1]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] });
const step = (t, a, b) => [[t, a], [t + 0.0005, b]];
// Where one beat's camera hands over to the next one's.
const JOIN = Object.freeze({
  side: { ...view(-90, 3), fit: AIRCRAFT, at: [0.1], margin: 1.1, lens: 12 },
  upright: { ...view(-84, 6), aim: CENTRE, span: mm(670, 625), phoneSpan: mm(630, 630), lens: 12 },
  rotors: { ...view(-40, 13), fit: AIRCRAFT, at: [0.1], margin: 1.16, lens: 14 },
  shape: { ...SHAPE_VIEW, fit: AIRCRAFT, at: [0.1], margin: 1.04, lens: 16 },
  open: { ...view(-74, 52), fit: AIRCRAFT, at: [0.1], margin: 1.04, lens: 16 },
  nose: { ...view(-62, 22), aim: at(-62, 0, -6), span: mm(330, 170), phoneSpan: mm(330, 260), lens: 18 },
  jig: { ...view(-52, 26), aim: at(-50, -40, -104), span: mm(300, 130), phoneSpan: mm(230, 170), lens: 18 },
  quarter: { ...view(-62, 24), aim: at(92, -104, -104), span: mm(230, 178), phoneSpan: mm(190, 190), lens: 18 },
  bare: { ...view(-58, 17), fit: BARE, at: [0.1], margin: 1.08, lens: 16 },
  stand: { ...view(-46, 13), aim: at(5, 0, -26), span: mm(570, 300), phoneSpan: mm(500, 330), lens: 16 },
  run: { ...view(-26, 10), aim: at(5, 0, -16), span: mm(470, 262), phoneSpan: mm(400, 330), lens: 16 },
});

const RESULT = {
  id: 'result', eyebrow: 'Result',
  title: text('23 of 26 requirements met', `${PAGE}.summary[1][1]`),
  line: text('Airframe and CAD complete, electronics integrated; 23 of 26 requirements met in the April 2026 review.', `${PAGE}.summary[1][1]`),
  phoneTitle: text('Airframe and CAD complete', `${PAGE}.summary[1][1]`), phoneLine: text('23 of 26 requirements met in the April 2026 review.', `${PAGE}.summary[1][1]`),
  leader: null, duration: 10, travel: [0.2, 1.7], caption: [1.5, 9.2], hold: 4.8,
  camera: { early: true, ...view(-46, 24), fit: AIRCRAFT, at: [4.6], margin: SIDES, lens: 16,
    path: [
      { t: 0.2, ...view(-14.04, 13.63), fit: AIRCRAFT, at: [0], margin: 1.16, lens: 0 },
      { t: 2.6, ...view(-44, 25), fit: AIRCRAFT, at: [4.6], margin: SIDES, lens: 16 },
      { t: 6.0, ...view(-52, 24), fit: AIRCRAFT, at: [4.6], margin: SIDES, lens: 16 },
      { t: 8.6, ...view(-74, 12), fit: AIRCRAFT, at: [9.4], margin: 1.1, lens: 14 },
      { t: 10, ...JOIN.side, at: [9.9] },
    ] },
  light: light(10, { softbox: [[0.35, 0], [1.7, 0.9]], sheen: [[0, 0]], roll: [[0, 0]], environment: [[0.35, 1], [1.7, 1.1]], key: [[0, 1]], fill: [[0, 1]], sky: [[0, 1]] }),
  pose: [], lines: [],
  channels: channels(10, {
    screws: [[0.45, 0], [1.05, 1], [7.8, 1], [8.3, 0]], cover: [[0.7, 0], [2.3, 0.95], [6.4, 0.95], [7.9, 0]],
    tail_screws: [[0.7, 0], [1.2, 1], [7.6, 1], [8.1, 0]], nose: [[1.2, 0], [2.7, 0.72], [6.2, 0.72], [7.6, 0]], tail: [[1.2, 0], [2.7, 0.8], [6.2, 0.8], [7.6, 0]],
    quarters: [[1.5, 0], [3.1, 0.62], [5.6, 0.62], [6.8, 0]], nuts: [[1.9, 0], [3.2, 0.8], [5.8, 0.8], [7.0, 0]], propellers: [[1.9, 0], [3.2, 0.9], [5.8, 0.9], [7.0, 0]],
  }),
};

const GOAL = {
  id: 'goal', eyebrow: 'Goal',
  title: text('Javelin VTOL', `${PAGE}.title`),
  line: text('Combine vertical takeoff with a low-drag forward-flight airframe, targeting 300 km/h.', `${PAGE}.engineering.goal`),
  leader: null, duration: 6.5, travel: [0, 0.001], caption: [0.5, 5.9], hold: 3.4,
  camera: { ...view(-90, 2), fit: AIRCRAFT, at: [0.1], margin: 1.03, lens: 10,
    path: [{ t: 0.001, ...JOIN.side }, { t: 1.6, ...view(-90, 1.5), margin: 1.08 }, { t: 5.0, ...view(-87, 2.5), margin: 1.08 }, { t: 6.5, ...JOIN.upright }] },
  light: light(6.5, SHOP), pose: [], lines: [], channels: channels(6.5, {}),
};

// Turned in place, about its own middle: nose up, then over to level. Two earlier places stay behind as pale copies; the arc is the way the nose
// goes from upright to level, and carries the word "Intended" from the beat's start to its end.
const NOSE_ARC = arcPoints(CENTRE, add(CENTRE, [0, 0, 287 * MM]), [0, 1, 0], -84);
const SEQUENCE = {
  id: 'sequence', eyebrow: 'Concept',
  title: text('Four-motor tail-sitter', `${DATA}.details[0].points[0]`),
  line: text('Four-motor differential thrust replaces flaps, ailerons, rudders, and servos in Javelin’s intended vertical-takeoff and forward-flight sequence.', 'caseStudySupplements.javelin.sections[4].items[0].value'),
  phoneLine: text('Four-motor differential thrust replaces flaps, ailerons, rudders, and servos', 'caseStudySupplements.javelin.sections[4].items[0].value'),
  leader: null, duration: 9.5, travel: [0, 0.001], caption: [1.6, 8.9], hold: 7.6,
  camera: { ...JOIN.upright, path: [{ t: 0.001, ...JOIN.upright }, { t: 8.0, ...view(-80, 8), aim: CENTRE, span: mm(670, 625), phoneSpan: mm(630, 630), lens: 12 }, { t: 9.5, ...JOIN.rotors }] },
  ghosts: [{ at: [2.6, 4.75], parts: OUTSIDE, out: [7.9, 8.7] }],
  overlays: [{ kind: 'mark', type: 'path', points: NOSE_ARC, heads: 'end', weight: 1.5, label: text('Intended', null), labelAt: 'middle', draw: [0, 0.5], out: [8.0, 8.7] }],
  light: light(9.5, SHOP), pose: [], lines: [],
  channels: channels(9.5, { pitch: [[0, 0], [0.1, 0], [1.9, 90], [3.0, 90], [6.6, 0]] }),
};

// Each pair in turn: the two rotors that turn faster, and the way the body then turns about its middle (tools/model-tour/README.md has the sums; a test
// works them out again from where the motors sit). Slow enough to be followed: about two blades pass a place in a second at most.
const EVEN = 1440 / 7.8, TIP = { pitch: -7, yaw: 7, roll: -9 };
const burst = (t, value) => [[t, 0], [t + 0.7, value], [t + 1.0, value], [t + 1.8, 0]];
const PUSH = Object.freeze({ low: 0.4, high: 1 });
// An arrow ahead of each rotor, along its own axle, as long as that rotor's pull stands for: short for an even pull, long for the faster pair.
const AXLE = 129 * D, HUB = { top_left: [-AXLE, AXLE], bottom_left: [-AXLE, -AXLE], bottom_right: [AXLE, -AXLE], top_right: [AXLE, AXLE] };
const ARROWS = QUARTERS.map((q) => ({ kind: 'mark', type: 'arrow', from: at(-2, ...HUB[q]), to: at(-132, ...HUB[q]), on: `motor_base_${q}`, by: { channel: `push_${q}`, from: 0, to: 1 }, hide: true, tone: 'blue', weight: 2, head: 11, casing: 1.2, draw: [0.3, 0.6], out: [8.3, 8.7] }));
const pushes = (q) => { const keys = [[0.3, 0], [1.3, PUSH.low]]; for (const [t, name] of [[1.9, 'top'], [4.0, 'right'], [6.1, 'pair']]) if (PAIRS[name].includes(q)) keys.push([t, PUSH.low], [t + 0.6, PUSH.high], [t + 1.0, PUSH.high], [t + 1.7, PUSH.low]); keys.push([8.0, PUSH.low], [8.6, 0]); return keys; };
const THRUST = {
  id: 'thrust', eyebrow: 'Control',
  title: text('Differential-thrust flight control', `${PAGE}.chapters[0].title`),
  line: text('Four-motor differential thrust must provide control without conventional control surfaces.', `${PAGE}.engineering.constraints[0]`),
  leader: null, duration: 9, travel: [0, 0.001], caption: [0.8, 8.3], hold: 2.8,
  camera: { ...JOIN.rotors, path: [{ t: 0.001, ...JOIN.rotors }, { t: 8.0, ...view(-44, 14), fit: AIRCRAFT, at: [0.1], margin: 1.16, lens: 14 }, { t: 9, ...JOIN.shape }] },
  overlays: ARROWS,
  light: light(9, SHOP), pose: [], lines: [],
  channels: channels(9, {
    spin: [[0, 0], [0.2, 0], [1.2, EVEN / 2, 'start'], [8.0, EVEN / 2 + 6.8 * EVEN, 'steady'], [9, 1440, 'stop']],
    top: [[1.9, 0], [3.7, 180]], right: [[4.0, 0], [5.8, 180]], pair: [[6.1, 0], [7.9, 180]],
    pitch: burst(2.1, TIP.pitch), yaw: burst(4.2, TIP.yaw), roll: burst(6.3, TIP.roll),
    ...Object.fromEntries(QUARTERS.map((q) => [`push_${q}`, pushes(q)])),
  }),
};

// The first prototype, in three captions under one name in the timeline. The aircraft turns grey-white and loses its motors and its four rear
// stabilizers; a stick through it, up out of a car's sunroof, and the air: it swings, more and more; the air stops, car and stick leave, the four
// stabilizers slide on one after another, and the present aircraft comes back from under the grey. It starts and ends in the shape step's view.
const FITTED = ['cover_joint', ...of(['wing_joints']), ...COVER_SCREWS, ...TAIL_SCREWS, ...motor(), ...propeller(), ...leads(), ...PITOT, ...CAMERA, 'antenna_stub', 'antenna_head'], SHELL = AIRCRAFT.filter((name) => !FITTED.includes(name));
const ROOFTOP = { ...view(-50, 24), aim: at(STICK.x + 10, 0, -138), span: mm(1060, 560), phoneSpan: mm(720, 660), lens: 14 };
const ALONE = { ...view(-54, 22), aim: at(20, 0, -4), span: mm(690, 330), phoneSpan: mm(590, 420), lens: 16 };
const FIRST_SHAPE = {
  id: 'prototype', eyebrow: 'Prototype',
  title: text('First prototype', `${FIRST}.items[0].label`),
  line: text('Printed in PLA, without rear stabilizers.', `${FIRST}.items[0].value`),
  leader: null, duration: 5, travel: [0, 0.001], caption: [0.45, 4.85], hold: 3.2,
  camera: { ...JOIN.shape, path: [{ t: 0.001, ...JOIN.shape }, { t: 1.8, ...ALONE }, { t: 3.3, ...ALONE, ...view(-52, 22) }, { t: 5, ...ROOFTOP }] },
  light: light(5, SHOP), pose: [], lines: [],
  clear: [{ parts: FITTED, out: [0.1, 0.8] }, { parts: SHELL, out: [1.15, 1.5] }],
  channels: channels(5, { proto: [[0, 0], [0.1, 0], [1.1, 1]], finned: [[0, 1], [1.5, 1], [2.2, 0]], car: [[0, 0], [3.3, 0], [4.7, 1]], stick: [[0, 0], [4.0, 0], [5, 0.8]] }),
};
const ROOF_TEST = {
  id: 'sunroof', eyebrow: 'Prototype',
  title: text('Sunroof test', `${FIRST}.items[1].label`),
  line: text('On a stick through its center of mass, at highway speed, it was very unstable.', `${FIRST}.items[1].value`),
  leader: null, duration: 7.5, travel: [0, 0.001], caption: [0.05, 7.45], hold: 4.7,
  camera: { ...ROOFTOP, path: [{ t: 0.001, ...ROOFTOP }, { t: 7.5, ...ROOFTOP, ...view(-46, 27) }] },
  light: light(7.5, SHOP), pose: [], lines: [],
  clear: [{ parts: AIRCRAFT, out: [-0.2, -0.1] }],
  channels: channels(7.5, { proto: [[0, 1]], car: [[0, 1]], stick: [[0, 0.8], [0.4, 1]], air: [[0, 0], [0.4, 0], [1.1, 1], [6.6, 1], [7.4, 0]], gust: [[0, 0], [0.5, 0], [7.5, 7, 'steady']], swing: [[0, 0], [0.5, 0], [0.501, 1], [6.2, 1], [7.5, 0]] }),
};
const FOUR = {
  id: 'stabilizers', eyebrow: 'Prototype',
  title: text('Four rear stabilizers', `${FIRST}.items[2].label`),
  line: text('Added after that test.', `${FIRST}.items[2].value`),
  leader: null, duration: 4.7, travel: [0, 0.001], caption: [0.2, 4.55], hold: 2.75,
  camera: { ...ALONE, path: [{ t: 0.001, ...ROOFTOP, ...view(-46, 27) }, { t: 1.4, ...ALONE, ...view(-54, 24) }, { t: 3.0, ...ALONE, ...view(-55, 24) }, { t: 4.7, ...JOIN.shape }] },
  light: light(4.7, SHOP), pose: [], lines: [],
  clear: [{ parts: SHELL, out: [-0.2, -0.1], in: [2.9, 3.15] }, { parts: FITTED, out: [-0.2, -0.1], in: [3.3, 4.2] }],
  channels: channels(4.7, { proto: [[0, 1], [3.15, 1], [4.2, 0]], fins: [[0, 0], [0.8, 0], [1.4, 1], [1.8, 2], [2.2, 3], [2.8, 4]], car: [[0, 1], [0.9, 0]], stick: [[0, 1], [0.1, 1], [0.9, 0]] }),
};

const WING_VIEW = { ...SHAPE_VIEW, aim: at(118, -76, -58), span: mm(240, 158), phoneSpan: mm(205, 200), lens: 18 };
const SHAPE = {
  id: 'shape', eyebrow: 'Shape',
  title: text('Aerodynamics and structure', `${DATA}.details[1].title`),
  line: text('Von Karman ogive nose, swept wing, NACA-0008 stabilizers, and motor fairings.', 'caseStudySupplements.javelin.sections[4].items[1].value'),
  leader: null, duration: 8.2, travel: [0, 0.001], caption: [0.7, 7.0], hold: 2.6,
  camera: { ...JOIN.shape, path: [{ t: 0.001, ...JOIN.shape }, { t: 3.4, ...SHAPE_VIEW, fit: AIRCRAFT, at: [0.1], margin: 1.03, lens: 16 }, { t: 4.6, ...WING_VIEW }, { t: 6.5, ...WING_VIEW }, { t: 7.8, ...JOIN.open }, { t: 8.2, ...JOIN.open }] },
  light: light(8.2, SHOP), pose: [], lines: [],
  // (the one quarter's own propeller and nut go see-through: as white paper they would lie over its motor)
  clear: [{ parts: propeller(ONE), out: [3.2, 3.75], in: [7.2, 8.0] }, { parts: AIRCRAFT.filter((name) => !name.includes(ONE[0])), out: [3.2, 3.75], in: [7.2, 8.0], paper: true }],
  overlays: [{ kind: 'parts', inTurn: true, draw: [0.7, 2.0], out: [3.1, 3.4], items: [
    { label: text('Von Karman ogive nose', 'caseStudySupplements.javelin.sections[4].items[1].value'), part: 'nose', point: at(-195, -17.9, 4.2), stand: mm(3, -58), phoneStand: mm(3, -75), phone: true },
    { label: text('swept wing', `${PAGE}.chapters[1].paragraphs[0]`), part: 'wing_bottom_left', point: at(93.5, -62.3, -58.8), stand: mm(55, 0), phone: true },
    { label: text('motor fairings', `${PAGE}.chapters[1].paragraphs[0]`), part: 'wing_bottom_left', point: at(56.8, -103.3, -87.6), stand: mm(62, -20), phoneStand: mm(34, -40), phone: true },
    { label: text('NACA-0008 stabilizers', 'caseStudySupplements.javelin.sections[4].items[1].value'), part: 'tail', point: at(235.3, -1.1, 60.6), stand: mm(42, 10), phoneStand: mm(-6, 75), phone: true },
  ] }],
  channels: channels(8.2, { slice: [[3.8, 0], [4.9, 1], [6.3, 1], [7.1, 0]], face: [[4.2, 0], [5.1, 1], [6.1, 1], [6.8, 0]] }),
};

// The look inside, in two stops: the cover up and what sits in the front bay; then the rear, where the skins turn see-through: a speed controller in each
// wing root, and the video transmitter and its antenna in the tail. What would stand before them steps out first, what lies in a skin before the skin
// does; the front goes pale with it. Then the skins close again, the rear first, and the whole aircraft gives way to the comparison row.
const ROOTS = { ...view(-58, 46), aim: at(143, 0, -2), span: mm(262, 136), phoneSpan: mm(256, 196), lens: 16 };
const SKINS = ['tail', ...of(['wing'])], IN_SKINS = ['tail_inside', 'tail_deep', ...of(['wing_inside', 'wing_joints']), ...tubes()];
const ROUND_ROOTS = [...motor(), ...propeller(), ...of(['lead_sleeve', 'cable_tie']), 'leads_top_left', 'esc_leads_top_left', ...TAIL_SCREWS];
const IN_FRONT = FRONT.filter((name) => ![...NOSE, ...COVER, ...COVER_SCREWS, ...PITOT, ...CAMERA, ...SHADES].includes(name));
const INSIDE = {
  id: 'inside', eyebrow: 'Inside',
  title: text('Avionics and electronics', `${DATA}.details[3].title`),
  line: text('Structure, RF transmission, heat separation, pitot exposure, and access share a compact printed airframe.', `${PAGE}.engineering.constraints[1]`),
  phoneLine: text('Structure, RF transmission, heat separation, pitot exposure, and access', `${PAGE}.engineering.constraints[1]`),
  leader: null, duration: 14.5, travel: [0, 0.001], caption: [0.9, 13.1], hold: 6.0,
  camera: { ...JOIN.open, path: [{ t: 0.001, ...JOIN.open }, { t: 6.8, ...view(-69, 55), fit: AIRCRAFT, at: [0.1], margin: 1.04, lens: 16 }, { t: 8.3, ...ROOTS }, { t: 11.1, ...ROOTS, ...view(-55, 48) }, { t: 12.6, ...view(-60, 40), fit: AIRCRAFT, at: [0.1], margin: 1.04, lens: 16 }, { t: 14.5, ...view(-43, 24), fit: AIRCRAFT, at: [0.1], margin: 1.08, lens: 16 }] },
  light: light(14.5, SHOP), pose: [], lines: [],
  clear: [{ parts: PACKS, out: [-0.2, -0.1], in: [1.5, 2.1] }, { parts: ONBOARD.folded, out: [4.0, 4.3], in: [14.6, 14.7] }, { parts: ONBOARD.joined, out: [-0.2, -0.1], in: [4.35, 4.85] }, { parts: [...COVER, ...COVER_SCREWS], out: [1.0, 1.8], in: [12.0, 12.6] },
    { parts: IN_FRONT, out: [6.7, 7.2], in: [12.55, 12.7] }, { parts: IN_SKINS, out: [6.7, 7.0], in: [11.9, 12.1] }, { parts: ROUND_ROOTS, out: [6.7, 7.2], in: [11.6, 12.2] }, { parts: SKINS, out: [6.9, 7.6], in: [11.2, 11.9], floor: 0.16 },
    { parts: ['nose_inside', ...PITOT, ...CAMERA, ...SHADES], out: [6.8, 7.4], in: [12.0, 12.6] }, { parts: ['nose'], out: [6.9, 7.6], in: [12.0, 12.6], floor: 0.16 },
    { parts: AIRCRAFT, out: [14.1, 14.5], in: [14.6, 14.7], paper: true }],
  overlays: [{ kind: 'edge', foot: true, draw: [7.0, 7.6], out: [12.0, 12.5] }, { kind: 'parts', inTurn: true, draw: [4.1, 5.5], out: [6.4, 6.7], items: [
    { label: text('Flight Controller', `${MORE}.bom.rows[11].note`), part: 'flight_controller', point: at(-128.3, 9.4, -3.3), stand: mm(23, -77), phoneStand: mm(0, -112), phone: true },
    { label: text('GPS Module', `${MORE}.bom.rows[6].note`), part: 'gnss_patch', point: at(-161.2, 0.3, 19.1), stand: mm(-51, 44), phoneStand: mm(2, 75), phone: true },
    { label: text('FPV camera', `${DATA}.details[3].points[2]`), part: 'camera_bore', point: at(-220.1, 1.9, -2.3), stand: mm(-42, 33), phone: false },
    { label: text('pitot tube', `${DATA}.details[3].points[1]`), part: 'pitot_tube', point: at(-250.6, -1.3, -7.5), stand: mm(2, -40), phoneStand: mm(2, -70), phone: true },
  ] }, { kind: 'parts', inTurn: true, hold: 10.3, draw: [8.2, 9.8], out: [10.9, 11.2], items: [
    { label: text('ESC', `${MORE}.bom.rows[8].note`), part: 'esc_board_top_right', point: at(72, 21.6, 10), stand: mm(20, 44), phoneStand: mm(10, 44), phone: true },
    { label: text('Video Transmitter', `${MORE}.bom.rows[4].note`), part: 'transmitter', point: at(172, -11, 4), stand: mm(6, -44), phoneStand: mm(8, -72), phone: true },
    { label: text('tail-mounted antenna', `${DATA}.details[3].points[2]`), part: 'antenna_head', point: at(249.1, -2, 8.4), stand: mm(24, 5), phoneStand: mm(-16, 60), phone: true },
  ] }],
  // (the cover and its screws go back while they are not to be seen)
  channels: channels(14.5, { screws: [[0.2, 0], [0.8, 1], [9, 1], [9.5, 0]], cover: [[0.5, 0], [1.8, 1], [9, 1], [9.5, 0]], packs: [[0, 0], ...step(0.05, 0, 1), [1.9, 1], [4.3, 0]] }),
};

// Five of the ten propellers of the owner's screening (three on a phone held upright), side by side at one scale: project-model-tour-javelin-props-20261225.js.
// Every mark rises along its measure; those that miss a line go pale one after another, the reason at that line. Calculated for 8S with 10% slip
// assumed, which is not how the aircraft is built; no propeller is said to be bought, fitted or chosen, and the aircraft's own one is off the page first.
const ROW_VIEW = view(-30, 10), ROW_SIDE = (() => { const side = cross([0, 0, 1], ROW_VIEW.dir), l = Math.hypot(...side); return side.map((v) => v / l); })(), ROW_UP = cross(ROW_VIEW.dir, ROW_SIDE), ROW_AT = at(19, -91, 91);
const onRow = (u, v) => ROW_AT.map((c, i) => c + (ROW_SIDE[i] * u + ROW_UP[i] * v) * MM);
// (blade upright in the picture's plane; `turn` degrees round it from edge-on, so that its twist is seen)
const rowTurn = (turn) => { const a = turn * DEG, back = ROW_VIEW.dir.map((v, i) => -v * Math.cos(a) - ROW_SIDE[i] * Math.sin(a)); return fromAxes(back, cross(ROW_UP, back), ROW_UP); };
function candidatePart(name, c) {
  const k = CANDIDATES.indexOf(name), on = c.candidates || 0;
  return { position: onRow(across(k), 0), quaternion: rowTurn(mix(...TURN, smooth(on))), visible: on > 0 };
}
const ROW_LEFT = -GUTTER / 2, ROW_DOWN = HIGH / 2 - HEADROOM - REACH; // (where the whole comparison's middle is from the row's own, mm)
const FALLS = (() => { let next = 5.55; return SHOWN_PROPS.map((row) => (fails(row) === 'speed' ? [3.5, 4.1] : fails(row) === 'mach' ? [next, (next += 0.4) + 0.2] : null)); })();
const COMPARE = { ...ROW_VIEW, aim: onRow(ROW_LEFT, -ROW_DOWN), span: mm(GUTTER + SHOWN_PROPS.length * APART, HIGH), phoneSpan: mm(SHOWN_PROPS.length * APART, 2 * REACH + 8), phoneShift: mm(-ROW_LEFT, ROW_DOWN), margin: 1, lens: 16 };
const PROPELLERS = {
  id: 'propellers', eyebrow: 'Propellers',
  title: text('Propeller suitability', `${PAGE}.engineering.checks[1][0]`),
  line: text('MATLAB screening of 10 candidates for RPM, pitch speed, and tip Mach', `${PAGE}.engineering.checks[1][1]`),
  evidence: text('Calculated selection', `${PAGE}.engineering.checks[1][3]`),
  leader: null, duration: 10, travel: [0, 0.001], caption: [0.9, 9.2], hold: 7.4,
  camera: { ...COMPARE, panel: 'compare', path: [{ t: 0.001, hold: 8.899, ...COMPARE }, { t: 8.901, ...JOIN.nose, panel: null }, { t: 10, ...JOIN.nose, panel: null }] },
  light: light(10, SHOP), pose: [], lines: [],
  clear: [{ parts: NOSE, out: [-0.2, -0.1], in: [8.901, 9.35], paper: true },
    { parts: CANDIDATES, out: [-0.2, -0.1], in: [0, 0.42], paper: true },
    ...CANDIDATES.flatMap((name, k) => FALLS[k] ? [{ parts: [name], out: FALLS[k], floor: 0.3, paper: true }] : []),
    { parts: CANDIDATES, out: [8.42, 8.9], paper: true }],
  overlays: [{ kind: 'compare', label: text('Propeller selection', `${DATA}.details[5].title`), tags: [text('Calculated', null), text('8S, 10% slip assumed', null)],
    say: text('Prop_Analysis.mlx screens 10 candidate propellers using estimated motor RPM, geometric pitch speed with 10% assumed slip, RPM limits and helical tip Mach.', `${MORE}.sections[2].items[1].value`),
    candidates: SHOWN_PROPS, sizes: SHOWN_PROPS.map((row) => text(sizeText(row), null)), measures: text('Diameter × pitch', null), plane: onRow, fits: text('Fits both', null), fitsAt: [6.75, 7.15], falls: FALLS,
    rows: [
      { of: 'speed', label: text('Pitch speed', null), unit: text('km/h', null), short: text('Pitch speed, km/h', null), limit: text('Goal 300 km/h', null), why: text('Too slow', null), at: GOAL_SPEED, from: 235, to: 345, rise: [2.0, 3.4] },
      { of: 'mach', label: text('Tip Mach', null), unit: text('at 300 km/h', null), short: text('Tip Mach at 300 km/h', null), limit: text('Limit 0.80', null), why: text('Tip too fast', null), at: MACH_LIMIT, from: 0.74, to: 0.98, digits: 2, rise: [4.3, 5.5] },
    ], draw: [1.0, 1.6], out: [7.9, 8.4] }],
  channels: channels(10, { shown: [[0, 2]], props: [[0, 0]], candidates: [[0, 0], [2.6, 1], [9.2, 1], ...step(9.3, 1, 0)] }),
};

const PRINTED = {
  id: 'printed', eyebrow: 'Airframe',
  title: text('Function-matched 3D-printed materials', `${DATA}.highlights[2]`),
  line: text('PPA-CF serves stiff, heat-exposed structure; ASA permits RF transmission; PC-FR serves flame-retardant parts.', 'caseStudySupplements.javelin.sections[4].items[1].value'),
  phoneLine: text('PPA-CF serves stiff, heat-exposed structure; ASA permits RF transmission', 'caseStudySupplements.javelin.sections[4].items[1].value'),
  leader: null, duration: 8, travel: [0, 0.001], caption: [0.7, 7.3], hold: 5.6,
  camera: { ...JOIN.nose, path: [{ t: 0.001, ...JOIN.nose }, { t: 3.2, ...view(-46, 14), aim: at(-66, 0, -5), span: mm(320, 160), phoneSpan: mm(310, 240), lens: 18 }, { t: 5.6, ...view(-74, 52), aim: at(-64, 0, -6), span: mm(330, 170), phoneSpan: mm(290, 220), lens: 18 }, { t: 6.3, ...view(-76, 53), aim: at(-64, 0, -6), span: mm(330, 170), phoneSpan: mm(290, 220), lens: 18 }, { t: 7.2, ...JOIN.jig }, { t: 8, ...JOIN.jig }] },
  light: light(8, { ...SHOP, sheen: [[0, 0], [1.0, 1], [6.0, 1], [7.2, 0]], roll: [[0, 0], [1.0, -50], [5.6, 40], [7.2, 0]], environment: [[0, 1.1], [3.6, 1.1], [5.2, 1.9], [6.3, 1.9], [7.0, 1.1]] }), pose: [], lines: [],
  clear: [{ parts: NOSE, out: [6.1, 6.85], in: [8.5, 8.6], paper: true }, { parts: ['jig', 'jig_tube'], out: [-0.2, -0.1], in: [6.55, 7.1], paper: true }],
  channels: channels(8, { shown: [[0, 2], ...step(6.2, 2, 2.5)], jig: [[0, 0], ...step(6.55, 0, 0.001), [7.25, 1]] }),
};

const TUBES = {
  id: 'tubes', eyebrow: 'Tubes',
  title: text('Designed a dedicated tube-cutting jig.', `${DATA}.details[1].points[2]`),
  line: text('Carbon tubes reinforce the wing and tail, with a dedicated cutting jig.', 'caseStudySupplements.javelin.sections[4].items[1].value'),
  leader: null, duration: 9.1, travel: [0, 0.001], caption: [0.8, 8.5], hold: 7.4,
  camera: { ...JOIN.jig, path: [{ t: 0.001, ...JOIN.jig }, { t: 2.4, ...view(-56, 27), aim: at(-50, -40, -104), span: mm(280, 124), phoneSpan: mm(230, 170), lens: 18 }, { t: 3.6, ...JOIN.quarter }, { t: 7.9, ...view(-68, 25), aim: at(92, -104, -104), span: mm(230, 178), phoneSpan: mm(190, 190), lens: 18 }, { t: 9.1, ...JOIN.quarter }] },
  light: light(9.1, SHOP), pose: [], lines: [],
  clear: [{ parts: ['jig', 'jig_tube'], out: [2.4, 2.9], in: [10.5, 10.6], paper: true }, { parts: wing(ONE), out: [-0.2, -0.1], in: [2.65, 3.3], paper: true }, { parts: wing(ONE), out: [4.4, 5.0], in: [8.0, 8.8], floor: 0.24 }, { parts: tubes(ONE), out: [-0.2, -0.1], in: [4.5, 5.0] }],
  channels: channels(9.1, { shown: [[0, 3]], jig: [[0, 1], [2.3, 1], [2.95, 0]], feed: [[0, 0], [0.4, 0], [2.4, 1]], quarters: [[0, 1]], tubes: [[0, 0.62], [5.1, 0.62], [7.4, 0]] }),
};

const ASSEMBLY = {
  id: 'assembly', eyebrow: 'Assembly',
  title: text('Integrated hardware', `${PAGE}.engineering.checks[2][0]`),
  line: text('The airframe and CAD are complete, with electronics integrated.', 'caseStudySupplements.javelin.sections[4].items[3].value'),
  leader: null, duration: 8.2, travel: [0, 0.001], caption: [1.0, 7.6], hold: 6.6,
  camera: { ...JOIN.bare, path: [{ t: 0.001, ...JOIN.quarter }, { t: 0.8, ...view(-60, 22), fit: wing(), at: [0.5], margin: 1.18, lens: 17 }, { t: 2.0, ...view(-59, 21), fit: BARE, at: [1.8], margin: 1.02, lens: 16 }, { t: 7.0, ...view(-52, 20), fit: BARE, at: [8], margin: 1.06, lens: 16 }, { t: 8.2, ...JOIN.stand }] },
  light: light(8.2, SHOP), pose: [], lines: [],
  clear: [{ parts: [...of(['wing', 'wing_inside', 'wing_joints', 'tube_*_1', 'tube_*_2'], QUARTERS.filter((q) => !ONE.includes(q)))], out: [-0.2, -0.1], in: [0.5, 1.1], paper: true }, { parts: controllers(QUARTERS.filter((q) => !ONE.includes(q))), out: [-0.2, -0.1], in: [0.5, 1.1], paper: true }, { parts: controllers(ONE), out: [-0.2, -0.1], in: [0.5, 1.1] }, { parts: [...FRONT, ...REAR], out: [-0.2, -0.1], in: [1.6, 2.4], paper: true }, { parts: motor(), out: [-0.2, -0.1], in: [5.0, 5.7] }, { parts: leads(), out: [-0.2, -0.1], in: [7.0, 7.5] }],
  channels: channels(8.2, { props: [[0, 0]], nuts: [[0, 0]], quarters: [[0, 1], [1.05, 1], [2.35, 0]], nose: [[0, 1], [1.7, 1], [3.4, 0]], tail: [[0, 1], [1.7, 1], [3.4, 0]], tail_screws: [[0, 1], [3.4, 1], [4.0, 0]], cover: [[0, 1], [3.3, 1], [4.6, 0]], screws: [[0, 1], [4.5, 1], [5.2, 0]], motors: [[0, 1], [5.2, 1], [6.8, 0]], motor_screws: [[0, 1], [6.7, 1], [7.3, 0]] }),
};

const RUN = Object.freeze({ from: 3.1, up: 1.0, on: 2.7, down: 0.9 }), RUN_TURNS = 4 * 360; // (whole turns, so that they stop as they stood)
const BENCH_TEST = {
  id: 'bench', eyebrow: 'Test',
  title: text('Bench test', `${MORE}.sections[3].title`),
  line: text('The motors have been spun on a white bench stand; the aircraft has not flown.', `${MORE}.sections[3].items[0].value`),
  leader: null, duration: 9, travel: [0, 0.001], caption: [1.0, 8.3], hold: 5.4,
  camera: { ...JOIN.stand, path: [{ t: 0.001, ...JOIN.stand }, { t: 1.4, ...JOIN.stand }, { t: 3.4, ...view(-32, 11), aim: at(5, 0, -16), span: mm(470, 262), phoneSpan: mm(410, 330), lens: 16 }, { t: 9, ...JOIN.run }] },
  light: light(9, SHOP), pose: [], lines: [],
  clear: [{ parts: ['stand'], out: [-0.2, -0.1], in: [0.1, 0.7] }, { parts: STRAP, out: [-0.2, -0.1], in: [2.5, 2.9] }],
  channels: channels(9, { props: [[0, 0]], stand: [[0, 1], ...step(0.05, 1, 0.34), [1.4, 0]], ground: [[0, 0], [0.9, 0], [1.6, 1]], strap: [[0, 0], [1.4, 0], [2.5, 1]], tied: [[0, 0], ...step(2.5, 0, 0.5), ...step(2.95, 0.5, 1)],
    spin: (() => { const { from, up, on, down } = RUN, rate = RUN_TURNS / (up / 2 + on + down / 2); return [[0, 0], [from, 0], [from + up, rate * up / 2, 'start'], [from + up + on, rate * (up / 2 + on), 'steady'], [from + up + on + down, RUN_TURNS, 'stop'], [8.0, RUN_TURNS], [8.0005, 0]]; })() }),
};

const STATUS = {
  id: 'status', eyebrow: 'Status',
  title: text('Airframe and planned flight tests', `${PAGE}.chapters[3].title`),
  line: text('In progress. 300 km/h is a design target, not flight-validated', `${PAGE}.summary[2][1]`),
  leader: null, duration: 7.4, travel: [0, 0.001], caption: [0.7, 6.0], hold: 3.8,
  camera: { ...view(-20, 13), fit: AIRCRAFT, at: [4.4], margin: 1.12, lens: 12, path: [{ t: 0.001, ...JOIN.run }, { t: 2.8, ...view(-23, 12), fit: AIRCRAFT, at: [4.4], margin: 1.12, lens: 15 }, { t: 4.6, ...view(-20, 13), fit: AIRCRAFT, at: [4.4], margin: 1.12, lens: 12 }] },
  returnHome: [4.7, 7.2],
  light: light(7.4, { ...SHOP, softbox: [[0, 1], [4.7, 1], [7.1, 0]], environment: [[0, 1.1], [4.7, 1.1], [7.1, 1]] }), pose: [], lines: [],
  clear: [{ parts: ['stand'], out: [1.5, 2.1], in: [7.9, 8] }, { parts: STRAP, out: [0.2, 0.5], in: [7.9, 8] }, { parts: propeller(), out: [-0.2, -0.1], in: [2.3, 2.9] }],
  channels: channels(7.4, { props: [[0, 0], ...step(2.2, 0, 1)], tied: [[0, 1], ...step(0.15, 1, 0.5), ...step(0.55, 0.5, 0)], strap: [[0, 1], [0.5, 1], [1.4, 0]], stand: [[0, 0], [1.3, 0], [2.3, 1]], ground: [[0, 1], [1.2, 1], [1.7, 0]], propellers: [[0, 1], [2.4, 1], [3.7, 0]], nuts: [[0, 1], [3.1, 1], [4.4, 0]] }),
};

const DESIGN = [RESULT, GOAL, SEQUENCE, THRUST, FIRST_SHAPE, ROOF_TEST, FOUR, SHAPE, INSIDE, PROPELLERS], FABRICATION = [PRINTED, TUBES, ASSEMBLY, BENCH_TEST, STATUS];
export const TOUR = Object.freeze({
  key: 'javelin', id: 'javelin-20261223', subject: 'aircraft', title: 'Javelin VTOL',
  sourceMotion: false, rig: RIG, toolkit, parts: {},
  light: { sheen: { surround: { low: 0.3, high: 0.6 }, strips: [
    { at: [0, 0.75, 0.66], long: [0, 0.66, -0.75], size: [12, 60], level: 5 }, { at: [-0.2, 0.95, 0.1], long: [1, 0, 0], size: [16, 75], level: 2.6 }] } },
  footprint: Object.freeze({ x0: 0.326, x1: 0.676, y0: 0.198, y1: 0.799 }),
  chapters: Object.freeze([{ id: 'design', label: 'Design', from: 0 }, { id: 'fabrication', label: 'Fabrication', from: DESIGN.length }]),
  beats: Object.freeze([...DESIGN, ...FABRICATION]),
});
