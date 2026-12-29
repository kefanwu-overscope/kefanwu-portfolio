// The making of Pool Sniper (2026-12-29): the plate cut roughly by plasma and then cleanly on the waterjet, the cue turned from a bar, the cue base
// milled from a block, the cover bent. What each piece looks like at a time, for the tour's rig. Millimetres. What is recorded and what is
// schematic: tools/pool-20261229/README.md.
import { UNIT as U } from './pool-frame-20261229.js';
import { HOLES, OUTLINE, THICK, WINDOWS } from './pool-plate-20261229.js';
import { CELLS, FINAL, GRID } from './pool-base-20261229.js';
import { createSheetCut, createCutParts, turnOf, SHEETS } from './project-model-tour-waterjet-20261223.js';
import { waterjetMachine, basinAt } from './project-model-tour-waterjet-machine-20261223.js';

const TAU = 2 * Math.PI, clamp01 = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, u) => a + (b - a) * u;
const circle = (x, y, r, n = 32) => Array.from({ length: n }, (unused, i) => [x + r * Math.cos(TAU * i / n), y + r * Math.sin(TAU * i / n)]);
const noise = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const UPRIGHT = typeof matchMedia === 'function' && matchMedia('(orientation: portrait), (max-width: 767px)').matches;
const flat = (origin) => Object.freeze({ origin, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], unit: U });
export const BOLT_HOLE = [221.91, 89.464]; // one of the motor's six, in the launcher's x and z

// ---- plasma: the motor's end of the plate, its holes as an early plate has them: small, lumpy, a nick where each was pierced ----
export const PLASMA_AT = Object.freeze([173, 57.5]);
const lumpy = (x, y, r, seed, n = 30) => Array.from({ length: n }, (unused, i) => { const a = TAU * i / n, q = r * (1 + 0.07 * Math.sin(3 * a + seed) + 0.05 * Math.sin(5 * a + 2.1 * seed)) + 0.55 * r * Math.max(0, Math.cos(a - seed * 1.7)) ** 14; return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
const own = ([x, z]) => [x - PLASMA_AT[0], z - PLASMA_AT[1]], MOTOR_HOLES = HOLES.filter(([x, z, r]) => r < 3 && Math.abs(Math.hypot(x - HOLES[0][0], z - HOLES[0][1]) - 27) < 7), ROUGH = [...MOTOR_HOLES, ...HOLES.filter(([x, z]) => (x > 107 && x < 109 && z > 100) || (x > 157 && x < 158))];
const rough = (l, seed, by = 0.45) => l.map(([x, y], i) => { const a = l[(i + l.length - 1) % l.length], b = l[(i + 1) % l.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = by * (Math.sin(i * 1.9 + seed) + 0.6 * Math.sin(i * 0.77 + 2 * seed)); return [x + (b[1] - a[1]) / d * w, y - (b[0] - a[0]) / d * w]; });
const stepped = (l, step) => l.flatMap((p, i) => { const q = l[(i + 1) % l.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)); return Array.from({ length: n }, (unused, k) => [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]); });
const EARLY = [[105, 4], [245, 4], [248.9, 8], [248.9, 104], [246.8, 109], [241.9, 111], [105.9, 111], [100.9, 109], [98.9, 104], [98.9, 10], [101, 5.6]].map(own), bigNick = (() => { const [x, y] = own(HOLES[0]); return Array.from({ length: 72 }, (unused, i) => { const a = TAU * i / 72, q = 17.2 + 0.12 * Math.sin(9 * a) + 1.5 * Math.max(0, Math.cos(a - 1.7)) ** 60; return [x + q * Math.cos(a), y + q * Math.sin(a)]; }); })();
const slot = (() => { const l = stepped(WINDOWS.find((w) => w.some(([x]) => x > 181 && x < 182)).map(own), 2.4); return l.map(([x, y]) => { const c = 184.05 - PLASMA_AT[0], m = 92.2 - PLASMA_AT[1]; return [c + (x - c) * (0.92 + 0.45 * Math.exp(-(((y - m) / 2.2) ** 2))), y]; }); })();
const TINT = 1.12; // how far in from a cut the heat has marked the plate (two of its holes lie 2.3 mm from an edge)
export const PLASMA = createSheetCut({ outline: rough(stepped(EARLY, 4), 1, 0.09), openings: [...ROUGH.map(([x, z, r], i) => { const [a, b] = own([x, z]); return { ring: lumpy(a, b, r * 0.82, 1.3 * i + 0.4), kind: 'hole' }; }), { ring: bigNick, kind: 'window' }, { ring: slot, kind: 'window' }],
  thickness: THICK, rim: TINT, sheet: { x: [-94, 94], y: [-78, 78] }, kerf: 1.6, rapid: 1.6, from: [-60, -20], clock: { from: 0.7, to: 4.0 }, lift: { from: 4.15, to: 5.0, clear: 20, at: [0, 6, 34], turn: turnOf([1, 0, 0], 12) } });
// Hot-rolled plate as the photograph of the finished first plate has it (assets/pool-sniper-build.webp): a dull mid to dark grey, a little warm, mottled in
// soft patches with short fine scratches across them, straight outer edges, and round every opening a dark burnt band.
const HOT_ROLLED = Object.freeze({ color: '#5c5954', roughness: 0.7, metalness: 0.4, grain: [11, 7, 0.03, 0.12], cloud: 0.34, knee: 0.2, edge: '#5d5954' });
export const PLASMA_KIT = createCutParts(PLASMA, { name: 'plasma', frame: flat([0, 0, 0.42]), metal: HOT_ROLLED, clock: (pose) => pose.channels.plasma, machine: false, line: { color: '#ffd9a0', wide: 2.4, tail: 14 } });
// (the kit's own metal, and over it what the heat leaves: burnt dark at the cut, brown and then a breath of blue further out, uneven along the edge)
const HEAT = [
  ['#include <roughnessmap_fragment>', `float poolHeat = wjWall ? 0.0 : wjOpen * step( - 1e6, vWjA.x ) * clamp( vWjB.z + 0.30 * wjNoise( vWjP.xy * 0.55 + 9.0 ) + 0.16 * wjNoise( vWjP.xy * 1.7 ), 0.0, 1.0 ) * smoothstep( 0.0, 0.12, vWjB.z );
	float poolSpeck = wjNoise( vWjP.xy * 1.15 + 60.0 ) * ( 1.0 - smoothstep( 0.4, 1.2, fwidth( vWjP.x ) * 1.15 ) ), poolScratch = smoothstep( 0.30, 0.46, wjNoise( vec2( 0.80 * vWjP.x + 0.60 * vWjP.y, 0.80 * vWjP.y - 0.60 * vWjP.x ) * vec2( 0.09, 1.9 ) + 11.0 ) ) * ( 1.0 - smoothstep( 0.3, 0.9, fwidth( vWjP.y ) * 1.9 ) );
	if ( ! wjWall ) {
		diffuseColor.rgb *= 1.0 + 0.10 * poolSpeck + 0.13 * poolScratch;
		diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.80, 0.88, 1.04 ), 0.55 * smoothstep( 0.05, 0.25, poolHeat ) * ( 1.0 - smoothstep( 0.25, 0.5, poolHeat ) ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.84, 0.72, 0.58 ), 0.6 * smoothstep( 0.28, 0.55, poolHeat ) );
		diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.026, 0.024, 0.022 ), 0.72 * smoothstep( 0.5, 0.95, poolHeat ) );
	} else diffuseColor.rgb *= 0.72 + 0.5 * wjDrag;
	#include <roughnessmap_fragment>`],
  // (the kit rounds an edge over its whole rim: here only the last of it, the rest of the marked band lies flat)
  ['#include <clearcoat_normal_fragment_begin>', `if ( ! wjWall ) normal = normalize( normal - ( vWjX * vWjB.x + vWjY * vWjB.y ) * wjOpen * ( 0.85 * vWjB.z * vWjB.z - 0.6 * smoothstep( 0.82, 1.0, vWjB.z ) ) );
	#include <clearcoat_normal_fragment_begin>`],
];
const heated = (part) => (part.material.shader?.key?.startsWith('wj-metal') ? { ...part, material: { ...part.material, shader: { ...part.material.shader, key: `pool-heat-${part.material.shader.key}`, fragment: [...part.material.shader.fragment, ...HEAT] } } } : part);
// Dross: what the arc blew through and what stuck there, small beads under the cut, hanging a little, and a crumb or two on the face beside each
// pierced hole. In the plate's own numbers, on the piece; each is there once the arc has gone by.
const BEAD = (() => { const v = [[0, 0, 1], [1, 0, 0], [0.31, 0.95, 0], [-0.81, 0.59, 0], [-0.81, -0.59, 0], [0.31, -0.95, 0], [0, 0, -1]], f = []; for (let i = 1; i < 6; i++) { const n = i % 5 + 1; f.push(0, i, n, 6, n, i); } return { v, f }; })();
const DROSS = PLASMA.loops.flatMap((loop, l) => { const out = [], n = loop.ring.length, hole = loop.kind === 'hole'; let gone = 0;
  for (let i = 0; i < n; i++) { const p = loop.ring[i], q = loop.ring[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1]); gone += d; const spot = 1.5 + 5 * noise(i, l); if (gone < spot || noise(i, l + 40) < (hole ? 0.35 : 0.5)) continue; gone = 0;
    const r = 0.3 + 0.42 * noise(i, l + 9) ** 2; out.push({ x: p[0], y: p[1], z: -THICK - 0.15 * r, r: [r, r * (0.8 + 0.5 * noise(i, l + 3)), r * (0.9 + 1.1 * noise(i, l + 5))], t: loop.closes }); }
  if (hole) { const cx = loop.ring.reduce((s, v) => s + v[0], 0) / n, cy = loop.ring.reduce((s, v) => s + v[1], 0) / n, R = Math.max(...loop.ring.map(([x, y]) => Math.hypot(x - cx, y - cy)));
    for (let k = 0; k < 3; k++) { const a = TAU * (0.6 + 0.12 * k + 0.1 * noise(k, l + 60)), q = R - 0.1 + 0.8 * noise(k, l + 70), r = 0.24 + 0.24 * noise(k, l + 80); out.push({ x: cx + q * Math.cos(a), y: cy + q * Math.sin(a), z: 0.02, r: [r, r * 0.8, r * 0.5], t: loop.closes }); } }
  return out; });
const DROSS_PART = { name: 'plasma_dross', vertices: DROSS.length * BEAD.v.length, index: () => Uint32Array.from(DROSS.flatMap((unused, i) => BEAD.f.map((v) => v + i * BEAD.v.length))), cast: false, material: { color: '#34302d', roughness: 0.62, metalness: 0.35 },
  changed: ({ channels: c }) => `${DROSS.filter(({ t }) => c.plasma > t && c.plasma < t + 0.3).length ? c.plasma : DROSS.filter(({ t }) => c.plasma > t).length}`,
  positions({ channels: c }, out) { DROSS.forEach(({ x, y, z, r, t }, i) => { const g = clamp01((c.plasma - t) / 0.3); BEAD.v.forEach((v, k) => out.set([x + g * r[0] * v[0], y + g * r[1] * v[1], z + g * r[2] * v[2]], 3 * (i * BEAD.v.length + k))); }); } };

// ---- the waterjet: the whole side plate, held at both ends; its round holes are there already ----
export const JET_AT = Object.freeze([68.9, 55.6]);
const lay = ([x, z]) => [x - JET_AT[0], z - JET_AT[1]], MIDDLE = [0, -60], STANDOFF = 4, SLAT = 76.2, over = (x) => (Math.round(x / SLAT - 0.5) + 0.5) * SLAT;
export const JET = createSheetCut({ outline: OUTLINE.map(lay), openings: [...HOLES.map(([x, z, r]) => ({ ring: circle(...lay([x, z]), r, r > 5 ? 56 : 24), kind: 'hole' })), ...WINDOWS.map((w) => ({ ring: w.map(lay), kind: 'window' }))], thickness: THICK,
  sheet: { x: [-212, 212], y: [-84, 84] }, done: 'holes', from: [-160, -60], startAt: [-176, -20], rapid: 1.5, clock: { from: 1.0, to: 3.9 }, lift: { from: 4.0, to: 5.0, clear: 60, at: [0, 20, 96], turn: turnOf([1, 0, 0], 16) } });
// (its water is pale, not basinAt's dark grey, which going white round the plate looked like a ring of smoke)
export const JET_KIT = createCutParts(JET, { name: 'jet', frame: flat([0, 0, 0.42]), metal: SHEETS.aluminium, clock: (pose) => pose.channels.jet, water: { ...basinAt(MIDDLE), tone: '#8b9694', toward: [0, -1] }, jet: { standoff: STANDOFF, wide: 1.6 }, spray: { size: 2.2, splash: 2.2 },
  clamps: [-1, 1].flatMap((side) => [-1, 1].map((end) => ({ at: [end * over(114), side * 74], out: [0, side] }))) });
const ROOM = UPRIGHT ? [170, 290] : [190, 320], room = (near) => [mix(2400, ROOM[0], near ** 0.5), mix(3600, ROOM[1], near ** 0.5)];
export const JET_MACHINE = waterjetMachine(JET_KIT, { clock: (pose) => pose.channels.jet, middle: MIDDLE, standoff: STANDOFF, file: '../waterjet-20261223/waterjet.glb.gz', head: { start: 100, down: 0.8, away: 170, over: 60, park: UPRIGHT ? [600, 40] : [430, 220], leave: 0.9 },
  // (plain: as the machine comes it comes up out of the page's white all together; later its bridge goes as a fine grain)
  shown: ({ channels: c }) => ({ plain: c.jet < 0.9, bed: c.bed, bridge: c.bridge, head: c.jetHead, fade: room(c.jetNear) }) });

// ---- the cue on the lathe: the bar's radius by place and by how far the tool has come; its far end runs on the tailstock's live centre ----
export const LATHE = Object.freeze({ face: -96, grip: 24, long: 166, axis: [0, 0, 64], raw: 6.35, last: 5, start: 1.5, seat: 3 }); // (start: the tool begins so far past the bar's end; seat: how deep the centre's point sits in it)
export const cutAt = (turn) => { const u = clamp01(turn); return { u, x: mix(LATHE.long + LATHE.start, 24, u) }; }; // the tool's tip, from the chuck's face (turn: 0 to 1, the one cut)
export const radiusAt = (turn, x) => (turn > 0 && x >= 4 && x > cutAt(turn).x ? LATHE.last : LATHE.raw);
const RINGS = 150, SIDES = 36, xs = Array.from({ length: RINGS }, (unused, i) => -LATHE.grip + (LATHE.long + LATHE.grip) * i / (RINGS - 1));
const place = (x, y, z) => [(LATHE.axis[0] + LATHE.face + x) * U, (LATHE.axis[1] + y) * U, (LATHE.axis[2] + z) * U];
const barIndex = () => { const out = []; for (let r = 0; r + 1 < RINGS + 2; r++) for (let s = 0; s < SIDES; s++) { const n = (s + 1) % SIDES, a = r * SIDES; out.push(a + s, a + SIDES + n, a + SIDES + s, a + s, a + n, a + SIDES + n); } return Uint32Array.from(out); };
export const toolTip = (turn) => place(cutAt(turn).x, -LATHE.last, 0);
const helix = { rings: 46, turns: 4.5 };
// Aluminium as a tool leaves it, in the part's own millimetres. The bar: drawn lines along it as it was bought, fine rings behind the tool. The block: the
// end mill's overlapping arcs on what lies flat, its flutes' upright lines on the walls. Each pattern is gone before it is finer than a pixel. What it
// mirrors depends on the place as well as on the way it faces (light and dark walls a hand's width away), so that a flat face is not one grey.
const machined = (key, marks) => ({ key: `pool-machined-${key}`, vertexHead: 'varying vec3 vPoolAt; varying vec3 vPoolN; varying vec3 vPoolW;',
  vertex: [['#include <begin_vertex>', `#include <begin_vertex>\n\tvPoolAt = position * ${(1 / U).toFixed(6)}; vPoolN = normal; vPoolW = mat3( modelMatrix ) * position * ${(1 / U).toFixed(6)};`]],
  fragmentHead: `varying vec3 vPoolAt; varying vec3 vPoolN; varying vec3 vPoolW;
float poolHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float poolNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return 2.0 * mix(mix(poolHash(i), poolHash(i + vec2(1.0, 0.0)), f.x), mix(poolHash(i + vec2(0.0, 1.0)), poolHash(i + vec2(1.0, 1.0)), f.x), f.y) - 1.0; }
float poolSees(float at, float pitch) { return 1.0 - smoothstep(0.3, 0.9, fwidth(at) / pitch); }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>\n\tfloat poolMark = 0.0; { vec3 at = vPoolAt; ${marks} }\n\tdiffuseColor.rgb *= 1.0 + poolMark;`],
    ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = clamp(roughnessFactor - 0.35 * poolMark, 0.12, 0.8);'],
    ['#include <aomap_fragment>', `#include <aomap_fragment>
	{ vec3 hit = vPoolW * 0.022 + 1.4 * inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); float one = 0.5 + 0.5 * sin(dot(hit, vec3(1.9, 1.3, -1.1)) + 0.6), two = 0.5 + 0.5 * sin(dot(hit, vec3(-1.4, 2.6, 1.7)) + 2.2);
	float room = 0.42 + 0.75 * (0.65 * smoothstep(0.1, 0.9, one) + 0.35 * two); reflectedLight.indirectSpecular *= room; }`]] });
const BAR_MARKS = `float r = length(at.yz - vec2(${LATHE.axis[1].toFixed(2)}, ${LATHE.axis[2].toFixed(2)})), a = atan(at.z - ${LATHE.axis[2].toFixed(2)}, at.y), cut = 1.0 - step(${((LATHE.raw + LATHE.last) / 2).toFixed(2)}, r);
	float rings = 0.13 * poolNoise(vec2(at.x * 3.2, 1.0)) * poolSees(at.x, 0.31) + 0.07 * poolNoise(vec2(at.x * 0.7, 9.0)), drawn = 0.10 * poolNoise(vec2(at.x * 0.02, a * 26.0)) + 0.06 * poolNoise(vec2(at.x * 0.05, a * 9.0));
	poolMark = mix(drawn, rings, cut);`;
const BLOCK_MARKS = `vec3 n = abs(normalize(vPoolN)); float flat_ = smoothstep(0.7, 0.9, n.z), row = (at.y + 60.0) / 4.0, v = (fract(row) - 0.5) * 4.0, way = mod(floor(row), 2.0) < 0.5 ? 1.0 : -1.0;
	float arc = at.x * way - sqrt(max(0.0, 6.25 - v * v)), feed = 0.055 * sin(6.28318 * arc / 1.1) * poolSees(arc, 1.1) + 0.07 * poolNoise(vec2(arc * 0.8, floor(row)));
	float lap = -0.07 * (1.0 - smoothstep(0.0, 0.25 + fwidth(row), 0.5 - abs(fract(row) - 0.5)));
	float side = n.x > n.y ? at.y : at.x, wall = 0.075 * poolNoise(vec2(side * 1.6, at.z * 0.03)) * poolSees(side, 0.62) + 0.05 * poolNoise(vec2(side * 0.35, at.z * 0.02 + 5.0));
	poolMark = mix(wall, feed + lap, flat_);`;
const LATHE_PARTS = [
  { name: 'lathe_bar', dissolve: true, vertices: (RINGS + 2) * SIDES, index: barIndex, material: { color: '#c9ccd0', roughness: 0.3, metalness: 0.95, shader: machined('bar', BAR_MARKS) }, changed: ({ channels: c }) => `${c.turn}`, positions({ channels: c }, out) {
    const { x: tool, u } = cutAt(c.turn), moving = c.turn > 0 && u > 0 && u < 1; // (the rings on both sides of the tool stand at the shoulder)
    let i = 0, near = 0; if (moving) near = xs.reduce((best, x, n) => (Math.abs(x - tool) < Math.abs(xs[best] - tool) ? n : best), 1);
    for (let r = 0; r < RINGS + 2; r++) { const end = r < 1 || r > RINGS, n = Math.min(RINGS - 1, Math.max(0, r - 1)); let x = xs[n], q; if (moving && n === near) { x = Math.min(LATHE.long, tool); q = radiusAt(c.turn, x - 0.02); } else if (moving && n === near + 1) { x = Math.min(LATHE.long, tool + 0.5); q = radiusAt(c.turn, tool + 0.02); } else q = radiusAt(c.turn, x); if (end) q = 0.01; for (let s = 0; s < SIDES; s++) { const a = TAU * s / SIDES; out.set(place(x, q * Math.cos(a), q * Math.sin(a)), 3 * i++); } } } },
  { name: 'lathe_chip', vertices: 2 * 2 * helix.rings, material: { color: '#989da3', roughness: 0.3, metalness: 0.85, side: 'double' }, index: () => { const out = []; for (let k = 0; k < 2; k++) for (let i = 0; i + 1 < helix.rings; i++) { const a = 2 * (k * helix.rings + i); out.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } return Uint32Array.from(out); }, changed: ({ channels: c }) => `${c.turn}`, positions({ channels: c }, out) {
    // (one curl, its root on the tip as long as the tool cuts: it turns and grows out over the insert, and each time it is long enough its outer part
    // breaks off and drops straight down)
    const { u, x } = cutAt(c.turn), on = c.turn > 0 && u < 1 && x < LATHE.long, tip = toolTip(c.turn).map((v) => v / U), cycle = (LATHE.long - x) / 24, n = Math.floor(cycle), age = cycle - n, STUB = 0.3, FALL = 0.32;
    for (let k = 0; k < 2; k++) { const loose = k === 1, base = 2 * k * helix.rings, fall = age / FALL, seen = on && (loose ? n > 0 && fall < 1 : true), from = loose ? STUB : 0, to = loose ? 1 : n > 0 ? mix(STUB, 1, age) : age, R = 2.9, spin = (loose ? n : cycle) * 11;
      for (let i = 0; i < helix.rings; i++) { const s = mix(from, to, i / (helix.rings - 1)), a = s * helix.turns * TAU - spin, r = R * Math.min(1, 7 * s) * (1 + 0.16 * Math.sin(5 * s + n)), p = [tip[0] + 15 * s + 0.5 * r * Math.cos(a), tip[1] - 9 * s + r * (Math.cos(a) - 1) * 0.6, tip[2] + 9 * s - 13 * s * s + r * (1 + Math.sin(a)) * 0.9 - (loose ? 165 * fall * fall : 0)], w1 = 1.7 * Math.min(1, 0.35 + 6 * s); for (const w of [0, 1]) out.set(seen ? [(p[0] + w * w1) * U, p[1] * U, (p[2] + 0.2 * w * w1) * U] : [tip[0] * U, tip[1] * U, tip[2] * U], 3 * (base + 2 * i + w)); } } } },
];

// ---- the cue base on the mill: a height field over the block, each point down to the lowest pass that has gone over it ----
const { nx, ny, x0, y0, step, low } = GRID;
export const MILL = Object.freeze({ at: [0, 0, 74], floor: -36.4, middle: [-46, 19.85] }); // the block's own middle (launcher x and z) stands here
const millPoint = (x, y, z) => [(MILL.at[0] + x) * U, (MILL.at[1] + y) * U, (MILL.at[2] + z) * U];
const RIM = (() => { const out = []; for (let i = 0; i < nx; i++) out.push(i); for (let j = 1; j < ny; j++) out.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) out.push((ny - 1) * nx + i); for (let j = ny - 2; j > 0; j--) out.push(j * nx); return out; })();
// Build a little of the exact tool path per idle slice, after the first
// picture. An early manual seek can synchronously finish the same iterator.
let plan, pending;
export function prepareMill() {
  if (plan) return true;
  pending ??= cutting();
  const step = pending.next();
  if (step.done) { plan = step.value; pending = null; }
  return step.done;
}
export function mill() {
  while (!prepareMill()) { /* seek before background preparation finished */ }
  return plan;
}
function* cutting() {
  const R = 2.5, reach = Math.ceil(R / step), disc = []; for (let a = -reach; a <= reach; a++) for (let b = -reach; b <= reach; b++) if (Math.hypot(a, b) * step <= R + 1e-6) disc.push([a, b]);
  const height = (n) => FINAL[n], over = 9, wide = nx + 2 * over, tall = ny + 2 * over; // (the cutter's middle may leave the block)
  const levels = [10, 5, -6.5, low], path = []; let at0 = [x0 - 6, y0 - 6];
  for (const level of levels) {
    const free = new Uint8Array(wide * tall); for (let j = 0; j < tall; j++) { if (!(j % 4)) yield; for (let i = 0; i < wide; i++) { let ok = 1; for (const [a, b] of disc) { const p = i - over + a, q = j - over + b; if (p < 0 || q < 0 || p >= nx || q >= ny) continue; if (height(q * nx + p) > level + 0.05) { ok = 0; break; } } free[j * wide + i] = ok; } }
    const spot = (i, j) => [x0 + (i - over) * step, y0 + (j - over) * step], runs = [], row = Math.round(4 / step), touches = (i, j) => { for (const [a, b] of disc) { const p = i - over + a, q = j - over + b; if (p >= 0 && q >= 0 && p < nx && q < ny) return true; } return false; };
    for (let j = 0, n = 0; j < tall; j += row, n++) { const line = []; for (let i = 0; i < wide; i++) { const good = free[j * wide + i] && touches(i, j); if (good) (line.at(-1)?.at(-1)?.[2] === i - 1 ? line.at(-1) : (line.push([]), line.at(-1))).push([...spot(i, j), i]); } if (n % 2) { line.reverse(); line.forEach((l) => l.reverse()); } runs.push(...line.filter((l) => l.length > 2)); }
    // (then once along every edge of what may be cut)
    const edge = []; for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) if (free[j * wide + i] && touches(i, j) && !(free[j * wide + i - 1] && free[j * wide + i + 1] && free[(j - 1) * wide + i] && free[(j + 1) * wide + i])) edge.push([...spot(i, j)]);
    const left = new Set(edge.keys()); let here = runs.length ? runs.at(-1).at(-1) : at0; while (left.size) { if (!(left.size % 16)) yield; let best = -1, d = Infinity; for (const k of left) { const q = Math.hypot(edge[k][0] - here[0], edge[k][1] - here[1]); if (q < d) { d = q; best = k; } } left.delete(best); if (d > 1.6 * step || !runs.length || !runs.at(-1).edge) { const l = []; l.edge = true; runs.push(l); } runs.at(-1).push(edge[best]); here = edge[best]; }
    for (const l of runs) { if (l.length < 2) continue; path.push({ level, points: l.map(([a, b]) => [a, b]) }); at0 = l.at(-1); }
  }
  // (a length for a clock: the way between two runs goes quicker and lifted)
  const keys = []; let run = 0, last = null; for (const { level, points } of path) { yield; if (last) { const d = Math.hypot(points[0][0] - last[0], points[0][1] - last[1]); if (d > 1.5) { keys.push({ run: run + 0.4, x: last[0], y: last[1], z: 19, cut: 0 }); run += 0.8 + d / 4; keys.push({ run: run - 0.4, x: points[0][0], y: points[0][1], z: 19, cut: 0 }); } } points.forEach((p, i) => { if (i) run += Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]); keys.push({ run, x: p[0], y: p[1], z: level, cut: 1 }); last = p; }); }
  const all = run, passes = nx * ny, times = Array.from({ length: levels.length }, () => new Float32Array(passes).fill(9)), order = levels;
  let visited = 0;
  for (const key of keys) if (key.cut) { if (!(visited++ % 96)) yield; const k = order.indexOf(key.z), ci = Math.round((key.x - x0) / step), cj = Math.round((key.y - y0) / step); for (const [a, b] of disc) { const p = ci + a, q = cj + b; if (p < 0 || q < 0 || p >= nx || q >= ny) continue; const n = q * nx + p; if (key.run / all < times[k][n]) times[k][n] = key.run / all; } }
  const tool = (u) => { const run = clamp01(u) * all; let a = 0, b = keys.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (keys[m].run <= run) a = m; else b = m - 1; } const p = keys[a], q = keys[a + 1], w = clamp01((run - p.run) / (q.run - p.run || 1)); return { x: mix(p.x, q.x, w), y: mix(p.y, q.y, w), z: mix(p.z, q.z, w), cut: p.cut && q.cut }; };
  return { times, order, tool, long: all, runs: path.length };
}
const EDGE = CELLS; // (grid points moved on to the part's own edges, so that its walls are straight)
const MILL_PARTS = [
  { name: 'mill_block', dissolve: true, vertices: nx * ny + 2 * RIM.length + 1, material: { color: '#c3c6c9', roughness: 0.36, metalness: 0.95, shader: machined('block', BLOCK_MARKS) }, index: () => { const out = []; for (let j = 0; j + 1 < ny; j++) for (let i = 0; i + 1 < nx; i++) { const a = j * nx + i; if ((i + j) % 2) out.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx); else out.push(a, a + 1, a + nx, a + 1, a + nx + 1, a + nx); } const n = nx * ny, m = RIM.length; for (let k = 0; k < m; k++) { const b = (k + 1) % m; out.push(n + k, n + m + k, n + b, n + b, n + m + k, n + m + b); } return Uint32Array.from(out); },
    changed: ({ channels: c }) => `${c.mill}`, positions({ channels: c }, out) {
      const { times, order } = mill(), u = c.mill, top = (n) => { let z = 17; for (let k = 0; k < order.length; k++) if (times[k][n] <= u && order[k] < z) z = order[k]; return z; }, own = (n) => [x0 + (n % nx) * step + EDGE[2 * n] / 100, y0 + Math.floor(n / nx) * step + EDGE[2 * n + 1] / 100];
      for (let n = 0; n < nx * ny; n++) { const [x, y] = own(n); out.set(millPoint(x, y, top(n)), 3 * n); }
      RIM.forEach((n, k) => { const [x, y] = own(n), z = top(n); out.set(millPoint(x, y, z), 3 * (nx * ny + k)); out.set(millPoint(x, y, MILL.floor), 3 * (nx * ny + RIM.length + k)); }); out.set(millPoint(0, 0, MILL.floor), 3 * (nx * ny + 2 * RIM.length)); } },
];
const CHIPS = 54, LIFE = 0.42; // (small chips thrown off the cutter: each one leaves at its own moment and falls)
MILL_PARTS.push({ name: 'mill_chips', vertices: 4 * CHIPS, material: { color: '#a3a7ab', roughness: 0.35, metalness: 1, side: 'double' }, index: () => Uint32Array.from(Array.from({ length: CHIPS }, (unused, i) => [0, 1, 2, 2, 1, 3].map((v) => v + 4 * i)).flat()), changed: ({ channels: c }) => `${c.mill}|${c.seconds}`,
  positions({ channels: c }, out) { const { tool } = mill(), t = c.seconds, each = LIFE / CHIPS; for (let i = 0; i < CHIPS; i++) { const n = Math.floor(t / each - i / 1) , k = Math.floor((t - i * each) / LIFE), born = k * LIFE + i * each, age = t - born, u = c.mill - age * c.rate, from = tool(u), seen = u > 0 && c.mill < 1 && from.cut; void n; const a = TAU * noise(i, k), v = 40 + 90 * noise(i, k + 7), up = 60 + 90 * noise(i, k + 3), s = 0.5 + 0.8 * noise(i, k + 5), p = [from.x + 2.5 * Math.cos(a) + v * Math.cos(a) * age, from.y + 2.5 * Math.sin(a) + v * Math.sin(a) * age, Math.min(18, from.z + 6) + up * age - 420 * age * age], w = age * 26 + i; for (let q = 0; q < 4; q++) { const g = [(q & 1 ? s : -s) * 1.5, q & 2 ? s * 0.5 : -s * 0.5]; out.set(seen ? millPoint(p[0] + g[0] * Math.cos(w) - g[1] * Math.sin(a), p[1] + g[0] * Math.sin(w) * 0.6 + g[1], p[2] + g[0] * Math.sin(w) + g[1] * Math.cos(w)) : millPoint(0, 0, -30), 3 * (4 * i + q)); } } } });

export const MAKING_PARTS = Object.freeze([...PLASMA_KIT.parts.map(heated), DROSS_PART, ...JET_KIT.parts, ...LATHE_PARTS, ...MILL_PARTS].map((part) => ({ group: 'making', ...part })));
export const latheAt = place, millAt = millPoint;
