// TIG Master: what the steel does with heat, in the shaders. The rules' numbers go up as two small textures (the bead's stations, the pieces' heat) and are
// looked up for every pixel, so colours run smoothly and nothing is painted by hand. The puddle is the whole game: everything the rules know of it that an eye could see is drawn here (reach on either
// piece, length and tail, crown, sagging, the open gap between two edges that have not run together), and nothing else.
import * as THREE from 'three';
import { STATIONS, STATION, NX, NY, MARGIN, SEAM, CELLS, STATION_STRIDE, fillStations, fillPlate, tintColour, glowColour } from './weld-core.js';
import { UNIT, SCALE } from './weld-place.js';

const half = THREE.DataUtils.toHalfFloat, RAMP = 256, TINTS = [200, 1300], GLOWS = [500, 2100];
const picture = (data, w, h, format = THREE.RGBAFormat, type = THREE.HalfFloatType) => { const t = new THREE.DataTexture(data, w, h, format, type); t.minFilter = t.magFilter = type === THREE.FloatType ? THREE.NearestFilter : THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; };

export function createHeat(own) {
  const flat = new Float32Array(STATIONS * STATION_STRIDE), cells = new Float32Array(NX * NY * 2), stations = new Float32Array(STATIONS * 16), plate = new Uint16Array(NX * NY * 2), ramp = new Uint16Array(RAMP * 2 * 4), c = [0, 0, 0], room = new Float32Array(STATIONS), calm = new Float32Array(STATIONS);
  for (let i = 0; i < RAMP; i++) for (const [row, look, [a, b]] of [[0, tintColour, TINTS], [1, glowColour, GLOWS]]) { look(a + (b - a) * i / (RAMP - 1), c); for (let k = 0; k < 3; k++) ramp[(row * RAMP + i) * 4 + k] = half(c[k]); ramp[(row * RAMP + i) * 4 + 3] = half(1); }
  const uniforms = {
    uStations: { value: own(picture(stations, STATIONS, 4, THREE.RGBAFormat, THREE.FloatType)) }, uPlate: { value: own(picture(plate, NY, NX, THREE.RGFormat)) }, uRamp: { value: own(picture(ramp, RAMP, 2)) },
    uPool: { value: new THREE.Vector4(0, 0, 0, 0) },   // front, back, reach on the plate, reach up the tab (rules' mm)
    uPoolMore: { value: new THREE.Vector4(0, 0, 0, 0) }, // is there (0 to 1), how far the arc presses it down, how it shivers, seconds
    uClean: { value: 0 }, // 1 in clean light, 0 under the arc: bright light washes thin colours out, so they are laid on a little deeper there
    uTacks: { value: new THREE.Vector2(1, 1) }, // the two tacks are there (while the pieces are set together they are not yet)
    uArcAt: { value: new THREE.Vector3(0, 0, 0) }, uArc: { value: 0 }, uArcX: { value: 0 }, // the arc in the camera's space, its strength, where it stands on the seam
    // the joint: which way either piece runs from it (toward the visitor, up), where the upper sheet of a lap turns back (drawn mm, 0: nowhere) and which way it goes on, the open side; the open gap (mm), the tube's radius (drawn mm, 0: straight), the thinner piece (drawn mm)
    uDirA: { value: new THREE.Vector2(1, 0) }, uDirB: { value: new THREE.Vector2(0, 1) }, uBack: { value: new THREE.Vector2(-1, 0) }, uFold: { value: 0 }, uOpenWay: { value: new THREE.Vector2(0, 1) }, uGap: { value: 0.3 }, uRound: { value: 0 }, uThin: { value: 3 },
    uCrack: { value: 0 }, // the bend test: how far the bead has come off where it never held (drawn mm)
    uTheta: { value: 0 }, // how far round the tube the arc stands, radians
    uFlood: { value: 0 }, uRodAt: { value: new THREE.Vector3(3, 1, 1) }, // its light on everything round it: steady, without the arc's flutter; the rod's end beside it (along, out, how sharp its shadow is)
  };
  return { uniforms, load(s) {
    fillStations(s, flat); const at = (i, k) => flat[i * STATION_STRIDE + k];
    for (let i = 1, last = flat[3]; i < STATIONS; i++) { const o = i * STATION_STRIDE + 3; if (flat[o] === 0) flat[o] = last + 0.27; last = flat[o]; } // (the ripples run on under the pool, or the last one would tear)
    // a run of metal ends round: how far each station is from the nearest bare one; and its height, middle line and width are drawn a little calmer than they were laid
    let run = 0; for (let i = 0; i < STATIONS; i++) { run = at(i, 14) > 0.5 ? run + 1 : 0; room[i] = i === run - 1 ? 99 : run; } run = 0; for (let i = STATIONS - 1; i >= 0; i--) { run = at(i, 14) > 0.5 ? run + 1 : 0; room[i] = Math.min(room[i], STATIONS - i === run ? 99 : run); }
    for (const k of [0, 0, 0, 1, 1, 1, 2]) { for (let i = 0; i < STATIONS; i++) calm[i] = at(i, 14) > 0.5 ? (2 * at(i, k) + (i && at(i - 1, 14) > 0.5 ? at(i - 1, k) : at(i, k)) + (i < STATIONS - 1 && at(i + 1, 14) > 0.5 ? at(i + 1, k) : at(i, k))) / 4 : at(i, k); for (let i = 0; i < STATIONS; i++) flat[i * STATION_STRIDE + k] = calm[i]; }
    for (let i = 0; i < STATIONS; i++) { const near = Math.min(1, Math.max(0, room[i] - 0.5) * STATION / 1.9); flat[i * STATION_STRIDE + 14] = Math.sqrt(1 - (1 - near) * (1 - near)); if (!room[i]) { let k = 0; for (const j of [i - 1, i + 1, i - 2, i + 2]) if (!k && j >= 0 && j < STATIONS && room[j]) { k = 1; for (const n of [0, 1, 2]) flat[i * STATION_STRIDE + n] = at(j, n); } } }
    for (let i = 0; i < STATIONS; i++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) stations[(r * STATIONS + i) * 4 + k] = flat[i * STATION_STRIDE + r * 4 + k];
    fillPlate(s, cells); for (let k = 0; k < cells.length; k++) plate[k] = half(Math.min(60000, cells[k])); uniforms.uStations.value.needsUpdate = uniforms.uPlate.value.needsUpdate = true;
  } };
}

const num = (v) => { const t = String(+v.toFixed(5)); return /[.e]/.test(t) ? t : `${t}.0`; };
let edge = 0; const wide = CELLS.slice(6).map((d, i) => { const from = CELLS.slice(0, 6 + i).reduce((s, v) => s + v, 0); edge = from; return `clamp((d - ${num(from)}) / ${num(d)}, 0.0, 1.0)`; }).join(' + ');
// The lookups. x along the seam and y across it, in the rules' millimetres.
export const LOOKUPS = /* glsl */`
uniform highp sampler2D uStations; uniform sampler2D uPlate, uRamp; uniform vec4 uPool, uPoolMore; uniform vec2 uTacks; uniform float uClean; uniform vec3 uArcAt, uRodAt; uniform float uArc, uArcX, uTheta, uFlood, uFold, uGap, uRound, uThin, uCrack; uniform vec2 uDirA, uDirB, uBack, uOpenWay;
vec4 weldStation(int i, int row) { return texelFetch(uStations, ivec2(clamp(i, 0, ${STATIONS - 1}), row), 0); }
vec4 weldRow(int row, float x) { // four numbers of the bead at x, softened (a cubic B-spline over the stations, in full precision: the ripples' slopes come from it)
  float p = clamp(x, 0.0, ${num(SEAM)}) / ${num(STATION)} - 0.5, c = floor(p), f = p - c, g = 1.0 - f; int i = int(c);
  return (g * g * g * weldStation(i - 1, row) + (4.0 - 6.0 * f * f + 3.0 * f * f * f) * weldStation(i, row) + (4.0 - 6.0 * g * g + 3.0 * g * g * g) * weldStation(i + 1, row) + f * f * f * weldStation(i + 2, row)) / 6.0;
}
vec2 weldHeat(float x, float y) { // the piece at this place: its temperature now, and the one that made its colour
  float past = max(max(-${num(MARGIN)} - x, x - ${num(SEAM + MARGIN)}), 0.0), d = length(vec2(max(abs(y) - 0.5 * uGap, 0.0), past)), k = min(d, 6.0) + ${wide};
  return texture2D(uPlate, vec2((${num(NY / 2)} + (y < 0.0 ? -1.0 : 1.0) * max(k, 0.5)) / ${num(NY)}, (x + ${num(MARGIN)}) / ${num(NX)})).rg;
}
vec3 weldTint(float t) { return texture2D(uRamp, vec2(clamp((t - ${num(TINTS[0])}) / ${num(TINTS[1] - TINTS[0])}, 0.002, 0.998), 0.25)).rgb; }
vec3 weldGlow(float t) { return texture2D(uRamp, vec2(clamp((t - ${num(GLOWS[0])}) / ${num(GLOWS[1] - GLOWS[0])}, 0.002, 0.998), 0.75)).rgb; }
// a shadow that runs away from the arc: p from where it begins, way: along it, wide: half its width at its beginning and what each mm adds, soft: the same for its edge
float weldWedge(vec2 p, vec2 way, vec2 wide, vec2 soft) { float a = dot(p, way), off = abs(p.x * way.y - p.y * way.x), w = wide.x + wide.y * max(a, 0.0), s = soft.x + soft.y * max(a, 0.0); return smoothstep(-1.0, 2.5, a) * (1.0 - smoothstep(w - s, w + s, off)); }
float weldHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
float weldHash2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float weldNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(weldHash2(i), weldHash2(i + vec2(1, 0)), f.x), mix(weldHash2(i + vec2(0, 1)), weldHash2(i + vec2(1, 1)), f.x), f.y); }`;

// The bead's face. x along the seam; u from -1 (its toe on A) to 1 (its toe on B), a little beyond on either side. Gives drawn millimetres in the plane across the seam: toward the visitor, up.
export const FACE = /* glsl */`
const float S = ${num(SCALE)};
struct Bead { vec2 at; float liquid; float hole; float phase; float rim; float edge; float split; vec2 crater; };
struct Rows { vec4 a, b, c, d; };
Rows weldRows(float x) { return Rows(weldRow(0, x), weldRow(1, x), weldRow(2, x), weldRow(3, x)); }
float weldMiddle() { return uPool.x - min(0.5 * (uPool.x - uPool.y), 0.55 * (uPool.z + uPool.w)); } // where the pool is widest: its nose is a half circle, all the rest is its tail
vec2 weldToes(Rows k, float x) { // how far the metal reaches on A and on B, rules' mm: the bead as it lies, and the pool's own outline as it is now, round in front, running into the bead behind
  float on = uPoolMore.x, front = uPool.x, mid = weldMiddle(), seen = clamp(k.d.z, 0.0, 1.0); vec2 t = vec2(max(0.5 * k.a.y - k.a.z, -k.a.z + 0.05), max(0.5 * k.a.y + k.a.z, k.a.z + 0.05)) * seen;
  float ahead = clamp((x - mid) / max(front - mid, 0.01), 0.0, 1.0), nose = sqrt(max(0.0, 1.0 - ahead * ahead)), of = on * smoothstep(mix(uPool.y, mid, 0.5), mid, x) * step(x, front); t = mix(t, uPool.zw * nose, of);
  float cap = min(x, ${num(SEAM)} - x) / 2.2; if (cap < 1.0) t *= sqrt(max(0.0, 1.0 - (1.0 - cap) * (1.0 - cap))); // (both ends of the seam are round too)
  return t;
}
vec2 weldOut(float y) { float d = abs(y); return y < 0.0 ? uDirA * d : uFold > 0.0 && d > uFold ? uDirB * uFold + uBack * (d - uFold) : uDirB * d; } // a place on the steel, drawn mm out from the joint
Bead weldBead(Rows k, float x, float u) {
  float on = uPoolMore.x, front = uPool.x, back = uPool.y, mid = weldMiddle(), seen = clamp(k.d.z, 0.0, 1.0), high = k.a.x, sag = clamp(k.d.y, 0.0, 1.0); vec2 toes = weldToes(k, x); float a = toes.x, b = toes.y;
  Bead s; float v = clamp(u, -1.0, 1.0), t = 0.5 * (v + 1.0), dome = 1.0 - v * v;
  // what is wet: its tail is round while the pool stands or goes slowly, and runs out to a point when it is dragged along
  float slim = clamp((front - back) / max(uPool.z + uPool.w, 0.3), 0.8, 5.0), sharp = smoothstep(1.7, 3.0, slim), tail = clamp((x - back) / max(mid - back, 0.01), 0.0, 1.0), wide = pow(tail, mix(0.5, 1.05, sharp)), rim = min(x > mid ? 1.0 - abs(v) : wide - abs(v), (front - x) / max(0.5 * (uPool.z + uPool.w), 0.2) + 0.02);
  s.edge = rim; s.liquid = on * smoothstep(-0.03, 0.03, x > mid ? 1.0 : wide - abs(v)) * step(x, front + 0.01) * step(back, x);
  // two edges that have not run together: an open line between them, in the pool as in the bead
  s.split = clamp(1.0 - k.b.y, 0.0, 1.0) * seen; if (k.d.w < 0.5 && k.c.z > 0.98) s.split = 0.0;
  s.hole = k.b.w < 0.02 ? 0.0 : smoothstep(0.35, 0.65, k.b.w + 0.25 * (weldNoise(vec2(x * 2.0, u * 2.5)) - 0.5)) * smoothstep(1.0, 0.75, abs(u));
  // a keyhole: a sheet that hangs far opens in the middle before it falls
  float key = s.liquid * smoothstep(0.62, 0.95, sag); if (key > 0.0) s.hole = max(s.hole, smoothstep(0.42 * key + 0.05, 0.42 * key - 0.05, length(vec2((x - uArcX - 0.2) / max(0.5 * (uPool.z + uPool.w), 0.3), v))) * step(0.1, key));
  // the ripples: one coin for every dab, bowed back in the middle, a steep round rim and a long fall; where the pool was dragged along they are drawn out to a V
  float width = (a + b) * S, vee = smoothstep(1.8, 3.2, k.c.y), bow = clamp(mix(0.34, 0.85, vee) * (a + b), 0.2, 3.6); s.phase = weldRow(0, x + bow * (mix(sqrt(1.0 - 0.96 * v * v), 1.0 - abs(v), vee) - 0.2)).w; float cell = floor(s.phase), f = s.phase - cell, uneven = weldHash(cell + 3.0);
  float skew = 2.0 * pow(max(f, 0.0001), 0.8) - 1.0; s.rim = 1.0 - skew * skew; // (a rounded crescent, its crest toward its rim)
  float still = (1.0 - s.liquid) * (1.0 - s.hole) * seen, swell = 1.0 + 0.03 * (s.rim - 0.45) * still * smoothstep(1.0, 4.0, width); a *= swell; b *= swell;
  // the two toes on the steel, and the line between them. Its way off the joint: over it in a corner between two pieces, under the edge on an outside corner
  vec2 A = weldOut(-(a + 0.5 * uGap * step(0.0, uOpenWay.y - 0.99)) * S), B = weldOut((b + 0.5 * uGap * step(0.0, uOpenWay.y - 0.99)) * S), way = B - A; float chord = max(length(way), 0.001); vec2 out2 = vec2(way.y, -way.x) / chord; float off = dot(0.5 * (A + B), out2);
  float crown = 0.92 * S * high + 0.12 + 0.92 * max(-off, 0.0); crown = max(crown, off > 0.3 ? -0.94 * off : -uThin) * mix(1.0, smoothstep(0.0, 0.6, seen), 1.0 - s.liquid);
  float loose = s.split * (1.0 - s.liquid); dome = mix(dome, 1.0 - pow(abs(v), 5.0), 0.6 * loose); // (metal that did not flow out stands with round edges)
  crown += (k.c.w > 0.01 ? 1.1 * k.c.w * (0.7 + 0.6 * weldNoise(vec2(x * 1.7, v * 1.6 + 9.0))) : 0.0) + 0.35 * loose * step(0.05, high);
  float relief = (0.17 + 0.09 * uneven) * clamp((k.b.x - 0.05) * 12.0, 0.0, 1.3) * s.rim * (1.0 - v * v * v * v) * smoothstep(1.0, 5.0, width) + 0.09 * k.b.x * (weldNoise(vec2(x * 1.6, v * 1.7)) - 0.5);
  // the wet pool: pressed down under the arc, shivering a little; where the sheet hangs its middle sinks, more and more
  float under = exp(-pow((x - uArcX) * S / 2.0, 2.0) - v * v * 5.0), wave = sin(length(vec2((x - uArcX) * S, v * 2.6)) * 2.6 - uPoolMore.w * 26.0) * uPoolMore.z * 0.05, bowl = dome * dome, sink = uThin * (0.55 * sag + 0.95 * sag * sag);
  // where the arc went out the last pool set: a shallow dish with fine rings, not a smooth cap
  s.crater = vec2(length(vec2((x - min(uArcX, 71.5) + 0.22 * (a + b)) / max(0.42 * (a + b), 0.6), v * 0.95)), (1.0 - on) * step(8.0, uArcX) * k.b.y * (1.0 - s.hole));
  float lift = crown * dome - sink * bowl + relief * still * (1.0 - s.crater.y * smoothstep(1.1, 0.7, s.crater.x)) + s.liquid * (wave * dome - uPoolMore.y * under) - (uThin + 1.5) * s.hole;
  lift -= s.split * exp(-v * v * 26.0) * (0.5 * uThin + max(crown, 0.0)) * step(k.d.w, 0.98 + step(high, 0.05)); // (the gap between them)
  if (s.crater.y > 0.0) lift += s.crater.y * smoothstep(1.0, 0.7, abs(v)) * (0.012 * sin(s.crater.x * 19.0) * smoothstep(1.2, 0.7, s.crater.x) - min(0.8, 0.4 * max(high, 0.0)) * exp(-2.4 * s.crater.x * s.crater.x));
  s.at = mix(A, B, t) + out2 * lift; s.at += (B - weldOut(0.0)) / max(length(B), 0.01) * -uCrack * s.split * smoothstep(0.0, 1.0, v);
  float past = max(abs(u) - 1.0, 0.0); if (past > 0.0) s.at += ((u < 0.0 ? normalize(A + 0.0001) : normalize(B + 0.0001)) * 0.6 - out2 * 0.9) * past * 3.0; // (its foot goes under the steel, so no light shows below it)
  return s;
}
vec3 weldRoundOff(vec3 p) { if (uRound < 0.5) return p; float t = p.x / uRound, r = uRound + p.z; return vec3(r * sin(t), p.y, r * cos(t) - uRound); } // drawn mm, straight along x: bent round the tube
vec3 weldStraight(vec3 p) { if (uRound < 0.5) return p; return vec3(atan(p.x, p.z + uRound) * uRound, p.y, length(vec2(p.x, p.z + uRound)) - uRound); } // and back`;

// Light of the arc on whatever stands round it: hard, blue-white, and the only strong light while it burns. A term of its own (a point light this near would draw a hard oval): for its slope the light stands a little
// farther out than the arc does, or the plate it lies on would get none a finger's breadth away.
export const ARC_LIGHT = /* glsl */`
#ifndef ARC_WRAP
#define ARC_WRAP 0.08
#endif
{ vec3 toArc = uArcAt + vViewPosition; float far2 = dot(toArc, toArc) / ${num(UNIT * UNIT)}; vec3 L = normalize(toArc), H = normalize(L + normalize(vViewPosition)); float nl = max(dot(normal, L), 0.0), fall = uFlood / (1.0 + far2 / 170.0);
  vec3 arcColor = vec3(0.70, 0.87, 1.0); float arcLit = fall * (ARC_WRAP + 1.35 * nl); reflectedLight.directDiffuse += arcColor * arcLit / (1.0 + 0.35 * arcLit) * (0.05 + diffuseColor.rgb) * uArcSoft; reflectedLight.directSpecular += arcColor * fall * uArcShine * pow(max(dot(normal, H), 0.0), uArcSharp) * nl; }`;
// The same on the two pieces, which lie right beside it: there it falls off as it does on a real plate, is drawn out to a streak by the brushed steel, and throws the shadows of the torch and of the rod. Both lean over
// the work, so on each piece their shadows run away from the arc along the way they lean, wider and softer the farther out; they go where the torch goes. No shadow picture is drawn for them.
const PIECE_LIGHT = /* glsl */`
{ vec2 q = vec2((uArcX - weldX) * S, weldFar); float shade = weldWedge(q - uCup.xy * 5.0, uCup.xy, vec2(1.7, 0.21), vec2(0.5, 0.075)); shade = max(shade, weldWedge(q - uCup.xy * 30.0, uCup.zw, vec2(8.0, 0.14), vec2(3.5, 0.11)) * 0.9);
  float thin = weldWedge(q - vec2(-uRodAt.x, uRodAt.y), uRodWay, vec2(0.62, 0.012), vec2(0.30 + uRodAt.z, 0.03)) * (1.0 - 0.45 * uRodAt.z) * step(uRodAt.z, 1.5); float open_ = (1.0 - 0.80 * shade) * (1.0 - 0.70 * thin) * exp(-weldIn / 2.5);
  vec3 toArc = uArcAt + vViewPosition, V = normalize(vViewPosition); float far2 = dot(toArc, toArc) / ${num(UNIT * UNIT)}; vec3 up2 = normalize((viewMatrix * vec4(sin(uTheta) * uOpenWay.x, uOpenWay.y, cos(uTheta) * uOpenWay.x, 0.0)).xyz), L = normalize(toArc + up2 * 0.55), S_ = normalize(toArc + up2 * 0.15), H = normalize(S_ + V), T = normalize((viewMatrix * vec4(cos(uTheta), 0.0, -sin(uTheta), 0.0)).xyz), B = cross(normal, T);
  float nl = max(dot(normal, L), 0.0), fall = uFlood * open_ / (1.0 + far2 / 260.0), hn = max(dot(normal, H), 0.05), ht = dot(H, T) / 0.24, hb = dot(H, B) / 0.50; float arcLit = fall * (0.04 + 2.6 * nl), streak = exp(-(ht * ht + hb * hb) / (hn * hn)) * smoothstep(0.0, 0.12, dot(normal, S_));
  vec3 arcColor = vec3(0.70, 0.87, 1.0); reflectedLight.directDiffuse += arcColor * arcLit * (0.04 + diffuseColor.rgb) * uArcSoft; reflectedLight.directSpecular += arcColor * fall * streak * uArcShine * (0.35 + 0.65 * diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), 0.05));
  float under = 1.0 - 0.42 * uFlood * max(shade, 0.6 * thin); reflectedLight.indirectDiffuse *= under; reflectedLight.indirectSpecular *= under; reflectedLight.directSpecular *= mix(under, 1.0, 0.5); }`;

// Hooks a physical material into the heat. side: { uDir, uIn, uTurn, uSide } of a piece (weld-work.js), or none for what only gets the arc's light.
export function heated(material, uniforms, { side = null, soft = 0.72, shine = 0.35, sharp = 12, calm = false } = {}) {
  const plain = !side;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, side || {}, { uArcSoft: { value: soft }, uArcShine: { value: shine }, uArcSharp: { value: sharp } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWeld;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWeld = position;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWeld; uniform float uArcSoft, uArcShine, uArcSharp;\n${LOOKUPS}${plain ? '' : `\n${FACE}\nuniform vec2 uDir, uIn; uniform float uTurn, uSide; uniform vec4 uCup; uniform vec2 uRodWay;`}`);
    if (calm) shader.fragmentShader = `#define ARC_WRAP (0.9 * pow(max(dot(normalize(normal + 0.75 * normalize(vViewPosition)), L), 0.0), 2.0) + 0.55 * smoothstep(-0.25, 0.9, -dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)))\n${shader.fragmentShader}`.replace('#include <map_fragment>', '#include <map_fragment>\n { float blue = smoothstep(0.02, 0.12, diffuseColor.b - diffuseColor.r); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.18, 0.30) + 0.15 * dot(diffuseColor.rgb, vec3(0.33)), blue); }'); // (the handle's ring in the hall\'s cyan)
    if (!plain) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      vec3 weldP = weldStraight(vWeld / ${num(UNIT)}); vec2 weldQ = weldP.zy; float weldX = ${num(SEAM / 2)} - weldP.x / S, weldFar = max(uTurn > 0.0 ? weldQ.y - weldQ.x : abs(dot(weldQ, uDir)), 0.0), weldIn = uTurn > 0.0 ? 0.0 : max(dot(weldQ, uIn), 0.0); // (drawn mm: out along the piece, and into its steel)
      float weldY = uSide * (weldFar + weldIn * 0.9) / S; vec2 weldNow = weldHeat(weldX, weldY);
      Rows weldK = weldRows(weldX); vec2 weldT = weldToes(weldK, weldX); float weldToe = max((uSide < 0.0 ? weldT.x : weldT.y) + 0.5 * uGap * step(0.0, uOpenWay.y - 0.99), 0.0) * S, weldPast = weldFar - weldToe;
      float weldTacked = weldX < ${num(SEAM / 2)} ? uTacks.x : uTacks.y; vec4 weldSeen = weldK.d * weldTacked; weldNow = mix(vec2(20.0), weldNow, weldTacked);
      if (weldSeen.z > 0.35 && weldPast < -0.25 && weldIn < weldToe && dot(weldQ, uDir) > -0.01) discard; // (here lies the bead, or the hole it has left)
      float weldCut = weldSeen.x * weldSeen.z * smoothstep(1.1, 0.0, weldPast) * step(-0.6, weldPast) * exp(-weldIn);
      vec3 weldColour = weldTint(weldNow.y); weldColour = mix(vec3(dot(weldColour, vec3(0.3, 0.59, 0.11))), weldColour, 1.1 + 0.25 * uClean); diffuseColor.rgb *= weldColour;
      diffuseColor.rgb *= (1.0 - 0.80 * weldCut) * (1.0 - 0.22 * weldSeen.z * exp(-max(weldPast, 0.0) / 0.7)) * (1.0 - 0.45 * smoothstep(0.0, 6.0, weldIn));`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += weldGlow(min(weldNow.x, 1250.0)) * 0.26;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${plain ? ARC_LIGHT : PIECE_LIGHT}`);
  };
  material.customProgramCacheKey = () => `weld-3-${plain ? 'plain' : 'piece'}${calm ? '-calm' : ''}`;
  return material;
}

// The bead and its pool. pool: the mesh that goes with the pool and holds its front; the other holds all the rest of the seam.
export function beadMaterial(uniforms, { pool = false } = {}) {
  const material = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0.30, 0.297, 0.29), roughness: 0.44, metalness: 0.85, side: THREE.DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uArcSoft: { value: 0.20 }, uArcShine: { value: 0.75 }, uArcSharp: { value: 60 } });
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vBead;\n${LOOKUPS}\n${FACE}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 0.7071, 0.7071);')
      .replace('#include <begin_vertex>', /* glsl */`float beadFrom = uPool.y - 0.6, beadX = ${pool ? 'uPool.x - (uPool.x - beadFrom) * (1.0 - position.x) * (1.0 - position.x)' : 'position.x'}; vBead = vec2(beadX, position.y); Bead bead = weldBead(weldRows(beadX), beadX, position.y);
        vec3 transformed = weldRoundOff(vec3((${num(SEAM / 2)} - beadX) * S, bead.at.y, bead.at.x)) * ${num(UNIT)};`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vBead; uniform float uArcSoft, uArcShine, uArcSharp; uniform mat3 normalMatrix;\n${LOOKUPS}\n${FACE}\nvec3 beadPoint(Rows k, float x, float u) { vec2 at = weldBead(k, x, u).at; return vec3(-x * S, at.y, at.x); }`)
      .replace('#include <clipping_planes_fragment>', /* glsl */`#include <clipping_planes_fragment>
        float bx = vBead.x, bu = vBead.y; if ((bx < 9.0 && uTacks.x < 0.5) || (bx > ${num(SEAM - 9)} && uTacks.y < 0.5)) discard; ${pool ? 'if (uPoolMore.x < 0.02) discard;' : `if (uPoolMore.x > 0.02 && bx > uPool.y - 0.3 && bx < uPool.x) discard; if (weldRow(3, bx).z < 0.03) discard;`}
        Rows beadRows = weldRows(bx); Bead bead = weldBead(beadRows, bx, bu); vec4 beadHot = beadRows.c, beadMore = beadRows.b; if (bead.hole > 0.9) discard;`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        { // silver metal; each coin straw to bronze toward its rim and a breath of blue where the next one begins, some coins more than others; a valley is a soft line, never a black one
          float coin = weldHash(floor(bead.phase) + 1.7), strong = clamp((beadMore.x - 0.04) * 12.0, 0.0, 1.0) * (1.0 - bead.crater.y * smoothstep(1.1, 0.7, bead.crater.x)), low = (1.0 - bead.rim) * strong, // (a tack has no coins: a smooth button)
             cool = smoothstep(860.0, 420.0, beadHot.x) * (1.0 - bead.liquid);
          vec3 oxide = mix(mix(vec3(1.0, 0.95, 0.85), vec3(1.0, 0.86, 0.64), coin), mix(vec3(0.74, 0.78, 0.96), vec3(0.86, 0.72, 0.80), coin * coin), smoothstep(0.45, 1.0, low + 0.25 * (abs(bu) - 0.5))); oxide = mix(vec3(dot(oxide, vec3(0.3, 0.59, 0.11))), oxide, 1.62 + 0.2 * uClean);
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.74, 0.71, 0.69), oxide, cool), 1.0 - bead.liquid) * mix(1.0, 0.66 + 0.36 * sqrt(max(bead.rim, 0.0)), strong * (1.0 - bead.liquid) * (1.0 - 0.7 * smoothstep(0.7, 1.0, abs(bu))));
          float ring = bead.crater.x, dish = bead.crater.y * smoothstep(1.25, 0.95, ring) * (0.45 + 0.55 * cool); diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.56, 0.60, 0.72), vec3(0.88, 0.77, 0.60), smoothstep(0.25, 0.9, ring)), 0.9 * dish);
          float gapAt = 0.09 + 0.05 * weldNoise(vec2(bx * 0.9, 4.0)), bare = bead.split * smoothstep(gapAt + 0.05, gapAt - 0.03, abs(bu)), torn = bead.split * smoothstep(0.0, 0.6, uCrack) * smoothstep(0.55, 0.75, bu); // (the open gap between two edges; and where it never held, the bend test opens it)
          // the pool: a mirror of liquid steel with thin dark flecks of scale that drift back from the arc
          float drift = weldNoise(vec2((bx - uArcX) * 3.4 + uPoolMore.w * 3.0, bu * 5.0 + 0.8 * sin(bx * 1.3))) , fleck = 0.4 * smoothstep(0.80, 0.90, drift) * smoothstep(0.8, 2.6, (uArcX - bx)) * smoothstep(0.03, 0.16, bead.edge);
          diffuseColor.rgb *= 1.0 - 0.45 * smoothstep(620.0, 1150.0, beadHot.x) * (1.0 - bead.liquid); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.62, 0.54) * (1.0 - 0.75 * fleck), bead.liquid); diffuseColor.rgb *= 1.0 - 0.22 * smoothstep(0.84, 1.02, abs(bu)) * (1.0 - bead.liquid) - 0.5 * bead.split * smoothstep(0.80, 0.98, abs(bu)) * (1.0 - bead.liquid); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012), max(max(bead.hole, 0.96 * bare), 0.97 * torn)); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness + 0.10 * (1.0 - bead.rim), 0.13, bead.liquid); roughnessFactor = mix(roughnessFactor, 0.9, max(bead.hole, bead.split * smoothstep(0.2, 0.1, abs(bu))));')
      .replace('#include <normal_fragment_maps>', /* glsl */`{ const float E = 0.20; float un = clamp(bu, -0.95, 0.95), eu = un > 0.0 ? -0.05 : 0.05; vec3 p0 = abs(bu) > 0.95 ? beadPoint(beadRows, bx, un) : vec3(-bx * S, bead.at.y, bead.at.x), px = beadPoint(weldRows(bx + E), bx + E, un) - p0, pu = beadPoint(beadRows, bx, un + eu) - p0; /* (looked at over a fifth of a millimetre and never over its foot: a valley and the toe are soft then, not a black hairline) */ vec3 n = cross(pu, px); n = normalize(n * sign(dot(n, vec3(0.0, uOpenWay.y, uOpenWay.x)) + 1e-6)); vec3 plain = cross(pu, vec3(-1.0, 0.0, 0.0)); plain = normalize(plain * sign(dot(plain, vec3(0.0, uOpenWay.y, uOpenWay.x)) + 1e-6)); n = normalize(mix(n, plain, 0.85 * smoothstep(fract(bead.phase) < 0.3 ? 0.88 : 0.55, 0.12, bead.rim) * clamp((beadMore.x - 0.04) * 12.0, 0.0, 1.0) * (1.0 - bead.crater.y * smoothstep(1.1, 0.7, bead.crater.x)) * (1.0 - bead.liquid))); if (uRound > 0.5) { float t = (${num(SEAM / 2)} - bx) * S / uRound, c = cos(t), s = sin(t); n = vec3(c * n.x + s * n.z, n.y, c * n.z - s * n.x); } normal = normalize(normalMatrix * n); }`)
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        { vec3 solid = weldGlow(min(beadHot.x, 1180.0)) * 0.17; float near = exp(-pow((bx - uArcX) * S / 3.4, 2.0) - bu * bu * 1.1), line = smoothstep(-0.02, 0.03, bead.edge) * smoothstep(0.15, 0.05, bead.edge);
          vec3 wet = mix(vec3(0.46, 0.15, 0.03), vec3(0.95, 0.66, 0.36), near) * (0.35 + 0.65 * uArc) + vec3(1.0, 0.62, 0.28) * line * 0.55; totalEmissiveRadiance += mix(solid, wet, bead.liquid) * (1.0 - bead.hole) * (1.0 - 0.95 * bead.split * smoothstep(0.17, 0.07, abs(bu))); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${ARC_LIGHT}`);
  };
  material.customProgramCacheKey = () => `weld-3-bead-${pool}`;
  return material;
}
