// Small solids for the vine robot's gasket joint and air line (seven-tours-20261223): boxes and prisms, turned parts, hexagons and
// tubes, each vertex with its own finish, all in one mesh and one material. Three-free plain arrays, millimetres; nothing is
// downloaded. What is recorded and what is schematic: tools/model-tour/VINE-GASKET-AIR-20261223.md.
//
// Every solid is made in a frame of its own: { o, x, y, z }, right-handed, z the axis a turned part turns about and a prism is
// drawn out along.
const TAU = 2 * Math.PI, HALF = Math.PI / 2;
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : Number.isFinite(v) ? v : 0);
export const smooth = (v) => { v = clamp01(v); return v * v * v * (v * (v * 6 - 15) + 10); };
export const mix = (a, b, t) => a + (b - a) * t;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const scale = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
// A frame at `o` whose z looks along `z`; `x` is where its first axis should look, as nearly as it can.
export function frameAt(o = [0, 0, 0], z = [0, 0, 1], x = null) {
  const Z = unit(z), want = x || (Math.abs(Z[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]), X = unit(sub(want, scale(Z, dot(want, Z)))), Y = cross(Z, X);
  return { o, x: X, y: Y, z: Z };
}
export const inFrame = ({ o, x, y, z }, [a, b, c]) => [0, 1, 2].map((n) => o[n] + a * x[n] + b * y[n] + c * z[n]);

// finishes: colour (sRGB), roughness, metalness, and what the shader adds (KIND)
export const KIND = Object.freeze({ plain: 0, wood: 1, print: 2, tube: 3, cut: 4, bands: 5 });
const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
export const roundedBox = (w, h, r = 0, steps = 3) => {
  const a = w / 2, b = h / 2, R = Math.min(r, a - 1e-3, b - 1e-3);
  if (!(R > 0)) return [[a, -b], [a, b], [-a, b], [-a, -b]];
  return [[1, -1, -1], [1, 1, 0], [-1, 1, 1], [-1, -1, 2]].flatMap(([sx, sy, q]) => Array.from({ length: steps + 1 }, (unused, k) => { const t = HALF * (q + k / steps); return [sx * (a - R) + R * Math.cos(t), sy * (b - R) + R * Math.sin(t)]; }));
};
export const hexagon = (flats) => Array.from({ length: 6 }, (unused, k) => { const t = TAU * (k + 0.5) / 6, r = flats / Math.sqrt(3); return [r * Math.cos(t), r * Math.sin(t)]; });

export function solids(finishes) {
  const P = [], C = [], K = [], I = [], volumes = [];
  const vertex = (p, finish, shade = 1) => { const [hex, rough, metal, kind = 0] = finishes[finish], c = linear(hex); P.push(p[0], p[1], p[2]); C.push(c[0] * shade, c[1] * shade, c[2] * shade); K.push(rough, metal, kind); return P.length / 3 - 1; };
  // (rows of points, each row joined round when `closed`; a row runs to the right of the way the rows go, seen from outside)
  const grid = (rows, finish, { closed = false, shade } = {}) => {
    const at = rows.map((row, j) => row.map((p, i) => vertex(p, finish, shade ? shade(p, j, i) : 1)));
    for (let j = 0; j < at.length - 1; j++) for (let i = 0; i < at[j].length - (closed ? 0 : 1); i++) {
      const k = (i + 1) % at[j].length, a = at[j][i], b = at[j][k], c = at[j + 1][i], d = at[j + 1][k];
      I.push(a, b, d, a, d, c);
    }
    return at;
  };
  // (a flat, star-shaped face, its rim anticlockwise seen from outside)
  const fan = (ring, finish, { rim = null, shade = 1 } = {}) => {
    const at = rim || ring.map((p) => vertex(p, finish, shade)), middle = vertex(scale(ring.reduce(add, [0, 0, 0]), 1 / ring.length), finish, shade);
    for (let i = 0; i < at.length; i++) I.push(middle, at[i], at[(i + 1) % at.length]);
  };
  // (about its own middle, so that a cup, open at its mouth, is measured nearly whole)
  const volumeSince = (from) => { let v = 0; const m = [0, 0, 0], n = I.length - from; for (let t = from; t < I.length; t++) for (let k = 0; k < 3; k++) m[k] += P[3 * I[t] + k] / n; for (let t = from; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => { const i = 3 * I[t + k]; return [P[i] - m[0], P[i + 1] - m[1], P[i + 2] - m[2]]; }); v += dot(a, cross(b, c)) / 6; } return v; };
  const solid = (make) => { const from = I.length; make(); volumes.push(volumeSince(from)); };
  const api = {
    grid, fan, vertex,
    // An outline (anticlockwise) drawn out along z from h0 to h1; `bevel` rounds the two ends' edges; `flat`: its sides have sharp edges.
    prism(outline, h0, h1, finish, { frame = frameAt(), bevel = 0, flat = false, shade } = {}) {
      const c = [0, 1].map((n) => outline.reduce((m, p) => m + p[n], 0) / outline.length), half = [0, 1].map((n) => Math.max(...outline.map((p) => Math.abs(p[n] - c[n]))));
      const ring = (h, inset) => outline.map((p) => inFrame(frame, [c[0] + (p[0] - c[0]) * (1 - inset / half[0]), c[1] + (p[1] - c[1]) * (1 - inset / half[1]), h]));
      solid(() => {
        const rows = [], round = 3;
        if (bevel) for (let k = 0; k < round; k++) { const a = HALF * k / round; rows.push(ring(h0 + bevel * (1 - Math.cos(a)), bevel * (1 - Math.sin(a)))); }
        rows.push(ring(h0 + bevel, 0), ring(h1 - bevel, 0));
        if (bevel) for (let k = round - 1; k >= 0; k--) { const a = HALF * k / round; rows.push(ring(h1 - bevel * (1 - Math.cos(a)), bevel * (1 - Math.sin(a)))); }
        if (flat) for (let i = 0; i < outline.length; i++) grid(rows.map((row) => [row[i], row[(i + 1) % outline.length]]), finish, { shade });
        const at = flat ? null : grid(rows, finish, { closed: true, shade }), last = rows.length - 1;
        fan([...rows[0]].reverse(), finish, { rim: at && bevel ? [...at[0]].reverse() : null }); fan(rows[last], finish, { rim: at && bevel ? at[last] : null });
      });
    },
    // A box w by h by d, its middle at the frame's origin (or its foot, `foot`).
    box([w, h, d], finish, { frame = frameAt(), r = 1.2, bevel = 0.6, foot = false } = {}) { api.prism(roundedBox(w, h, r), foot ? 0 : -d / 2, foot ? d : d / 2, finish, { frame, bevel: Math.min(bevel, d / 2 - 1e-3, w / 2 - 1e-3, h / 2 - 1e-3) }); },
    // A profile of [radius, height] turned about z: up the outside (and down again inside, for a cup). Edges sharper than 35 degrees stay sharp.
    turned(profile, finish, { frame = frameAt(), sides = 32, shade } = {}) {
      const n = profile.length, way = (j) => Math.atan2(profile[j + 1][1] - profile[j][1], profile[j + 1][0] - profile[j][0]);
      const ring = ([r, h]) => Array.from({ length: sides }, (unused, i) => { const t = TAU * i / sides; return inFrame(frame, [r * Math.cos(t), r * Math.sin(t), h]); });
      solid(() => {
        let from = 0;
        for (let j = 1; j < n; j++) {
          const turn = j < n - 1 ? Math.abs(Math.atan2(Math.sin(way(j) - way(j - 1)), Math.cos(way(j) - way(j - 1)))) : Infinity;
          if (turn > 0.61) { const each = typeof finish === 'function' ? finish(profile[from], profile[j]) : finish; grid(profile.slice(from, j + 1).map(ring), each, { closed: true, shade }); from = j; }
        }
      });
    },
    // A round cord along a path of points, closed at both ends.
    tube(path, radius, finish, { sides = 14, caps = true, shade } = {}) {
      const rings = sweep(path, sides).map(({ p, u, v }, j) => Array.from({ length: sides }, (unused, i) => { const t = TAU * i / sides, r = typeof radius === 'function' ? radius(j) : radius; return [0, 1, 2].map((n) => p[n] + r * (Math.cos(t) * u[n] + Math.sin(t) * v[n])); }));
      solid(() => { grid(rings, finish, { closed: true, shade }); if (caps) { fan([...rings[0]].reverse(), finish); fan(rings[rings.length - 1], finish); } });
    },
    volumes,
    get vertices() { return P.length / 3; },
    // source: a point in the assembly's millimetres to the model's units; hand: -1 when that mirrors.
    done(source = (p) => p, hand = 1) {
      const position = new Float32Array(P.length);
      for (let i = 0; i < P.length; i += 3) position.set(source([P[i], P[i + 1], P[i + 2]]), i);
      const index = Uint32Array.from(I); if (hand < 0) for (let i = 0; i < index.length; i += 3) { const a = index[i + 1]; index[i + 1] = index[i + 2]; index[i + 2] = a; }
      return { position, index, color: Float32Array.from(C), attributes: { tourKind: { array: Float32Array.from(K), size: 3 }, tourPlace: { array: Float32Array.from(P), size: 3 } } };
    },
  };
  return api;
}
// The frames along a path, each turned from the last by no more than the path turns: { p, u, v, t }.
export function sweep(path) {
  const n = path.length, way = path.map((p, k) => unit(sub(path[Math.min(n - 1, k + 1)], path[Math.max(0, k - 1)])));
  let u = frameAt([0, 0, 0], way[0]).x; const out = [];
  for (let k = 0; k < n; k++) { u = unit(sub(u, scale(way[k], dot(u, way[k])))); out.push({ p: path[k], u, v: cross(way[k], u), t: way[k] }); }
  return out;
}
// A tube with some stiffness between two fittings: it leaves one along `a.way` and meets the other along `b.way` (the way it runs in), bending as
// little as its length allows. The curve that bends least between two directions is close to a cubic whose ends run straight for a while;
// `slack` is how long those are, a share of the distance, and `sag` how far (mm) its own weight lets the middle down.
export function stiffTube(a, b, { slack = 0.5, sag = 0, steps = 48, down = [0, -1, 0] } = {}) {
  const far = Math.hypot(...sub(b.at, a.at)), [ka, kb] = Array.isArray(slack) ? slack : [slack, slack], A = add(a.at, scale(unit(a.way), ka * far)), B = sub(b.at, scale(unit(b.way), kb * far));
  return Array.from({ length: steps + 1 }, (unused, i) => {
    const t = i / steps, s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t], hang = sag * (Math.sin(Math.PI * t) ** 2);
    return [0, 1, 2].map((n) => w[0] * a.at[n] + w[1] * A[n] + w[2] * B[n] + w[3] * b.at[n] + hang * down[n]);
  });
}
// The tightest bend along a path (mm), and its length.
export function tightest(path) {
  let least = Infinity;
  for (let k = 1; k < path.length - 1; k++) { const p = sub(path[k], path[k - 1]), q = sub(path[k + 1], path[k]), lp = Math.hypot(...p), lq = Math.hypot(...q); if (!(lp > 1e-6 && lq > 1e-6)) continue; const angle = Math.acos(Math.max(-1, Math.min(1, dot(p, q) / (lp * lq)))); if (angle > 1e-6) least = Math.min(least, (lp + lq) / 2 / angle); }
  return least;
}
export const lengthOf = (path) => path.reduce((l, p, k) => (k ? l + Math.hypot(...sub(p, path[k - 1])) : 0), 0);
// The point `s` millimetres along a path (with its lengths so far, `at`).
export const measured = (path) => { const at = [0]; for (let k = 1; k < path.length; k++) at.push(at[k - 1] + Math.hypot(...sub(path[k], path[k - 1]))); return { path, at, length: at[at.length - 1] }; };
export function pointAlong({ path, at }, s) {
  let lo = 0, hi = at.length - 1; const S = Math.max(0, Math.min(at[hi], s));
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (at[m] <= S) lo = m; else hi = m; }
  const t = at[hi] > at[lo] ? (S - at[lo]) / (at[hi] - at[lo]) : 0;
  return path[lo].map((v, n) => mix(v, path[hi][n], t));
}

// ---- the look: one material for all of it, each vertex with its finish ----
// wood: a plywood face, its grain up the sheet; print: the layer lines of a printed part, across z; tube: milky plastic, greyer where it is
// seen edge on; cut: the section of a printed part, its layers laid crosswise one on the next (LAYER: their height and width, mm); bands: the lid's pale lines.
export const LAYER = Object.freeze({ height: 1, line: 2.2 });
const HASH = 'float fitHash(vec2 p) { vec3 q = fract(p.xyx * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }\nfloat fitNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(fitHash(i), fitHash(i + vec2(1.0, 0.0)), f.x), mix(fitHash(i + vec2(0.0, 1.0)), fitHash(i + vec2(1.0, 1.0)), f.x), f.y); }';
const MATT = '0.3';
export const LOOK = Object.freeze({ color: '#ffffff', vertexColors: true, roughness: 0.5, metalness: 0, machine: true, shader: Object.freeze({ key: 'tour-vine-fittings', uniforms: {},
  vertexHead: 'attribute vec3 tourKind;\nattribute vec3 tourPlace;\nvarying vec3 vKind;\nvarying vec3 vPlace;', vertex: [['#include <begin_vertex>', '#include <begin_vertex>\n\tvKind = tourKind; vPlace = tourPlace;']],
  fragmentHead: `varying vec3 vKind;
varying vec3 vPlace;
${HASH}
// (a knot in the wood: its dark heart and the ring round it)
vec3 fitKnot(vec2 at, float wide) { float d = length((vPlace.xy - at) * vec2(1.0, 0.7)) / wide + 0.16 * (fitNoise(vPlace.xy / 5.0) - 0.5); return mix(vec3(1.0), vec3(0.62, 0.43, 0.29), 0.8 * (1.0 - smoothstep(0.35, 0.95, d)) + 0.22 * smoothstep(0.85, 1.1, d) * (1.0 - smoothstep(1.1, 1.75, d))); }
float fitIs(float kind) { return step(kind - 0.5, vKind.z) * step(vKind.z, kind + 0.5); }`,
  fragment: [['#include <color_fragment>', `#include <color_fragment>
	float fitPx = max(length(vec3(length(vec2(dFdx(vPlace.x), dFdy(vPlace.x))), length(vec2(dFdx(vPlace.y), dFdy(vPlace.y))), length(vec2(dFdx(vPlace.z), dFdy(vPlace.z))))), 1e-4);
	if (fitIs(${KIND.wood}.0) > 0.5) {
		// (slow bands of early and late wood, wandering, stretched up the sheet, with a fine streak over them)
		float wander = 9.0 * fitNoise(vec2(vPlace.x / 70.0, vPlace.y / 190.0)), ring = fitNoise(vec2((vPlace.x + 6.0 * wander) / 11.0, vPlace.y / 260.0)), streak = fitNoise(vec2(vPlace.x / 0.9, vPlace.y / 60.0)) - 0.5;
		diffuseColor.rgb *= mix(vec3(1.02, 1.015, 1.0), vec3(0.94, 0.885, 0.8), smoothstep(0.42, 0.86, ring)) * (1.0 + 0.05 * streak * (1.0 - smoothstep(0.4, 1.4, fitPx)))
			* fitKnot(vec2(126.0, 60.0), 12.0) * fitKnot(vec2(556.0, 74.0), 13.0) * fitKnot(vec2(262.0, 262.0), 7.0) * fitKnot(vec2(402.0, 556.0), 7.0) * fitKnot(vec2(230.0, 52.0), 8.0);
	}
	if (fitIs(${KIND.print}.0) > 0.5) {
		float f = abs(fract(vPlace.z / 0.8) - 0.5);
		diffuseColor.rgb *= 1.0 + 0.16 * (smoothstep(0.1, 0.5, f) - 0.5) * (1.0 - smoothstep(0.25, 0.7, fitPx / 0.8));
	}
	if (fitIs(${KIND.cut}.0) > 0.5) {
		// (every other layer is seen end on, line beside line; the ones between lie along the cut)
		vec2 at = vec2(vPlace.x / ${LAYER.line.toFixed(2)}, vPlace.y / ${LAYER.height.toFixed(2)}); float layer = floor(at.y), across = mod(layer, 2.0), up = fract(at.y) - 0.5, side = fract(at.x) - 0.5, edge = fitPx / ${LAYER.height.toFixed(2)};
		float seam = smoothstep(0.5 - 0.16 - edge, 0.5, abs(up)), between = (1.0 - across) * smoothstep(0.5 - 0.09 - 0.5 * edge, 0.5, abs(side)), seen = 1.0 - smoothstep(0.35, 0.8, edge);
		diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.62, seen * clamp(0.42 * seam + 0.16 * between, 0.0, 1.0));
		diffuseColor.rgb *= 1.0 + seen * (0.05 * across - 0.02);
	}
	if (fitIs(${KIND.bands}.0) > 0.5) {
		// (the pale lines round the robot's own lid: eight, 1.89 mm apart, from its lower face up)
		float f = vPlace.y / 1.89 - 0.16, wide = fitPx / 1.89, line = 0.6 * smoothstep(0.13 + 0.06 + 0.5 * wide, 0.13 - 0.06 - 0.5 * wide, abs(fract(f) - 0.5)) * step(0.0, f) * step(f, 8.0);
		diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.397, 0.407, 0.527), mix(line, 0.16 * step(0.0, f) * step(f, 8.0), smoothstep(0.5, 0.9, wide)));
	}`],
  ['#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n\troughnessFactor = vKind.x;'],
  ['#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n\tmetalnessFactor = vKind.y;'],
  // (printed plastic, rubber and wood give back little of the white room; bright metal all of it; a kind's fraction, under 0.5, is the finish's own share)
  ['#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n\tfloat fitOwn = vKind.z - floor(vKind.z + 0.5);\n\tif (fitOwn > 0.05) { material.specularColor *= fitOwn; material.specularF90 *= fitOwn; } else material.specularColor *= mix(' + MATT + ', 1.0, smoothstep(0.1, 0.4, vKind.y));'],
  ['#include <opaque_fragment>', `if (fitIs(${KIND.tube}.0) > 0.5) { float facing = clamp(abs(dot(normal, geometryViewDir)), 0.0, 1.0); outgoingLight *= mix(0.62, 1.0, smoothstep(0.0, 0.8, facing)); outgoingLight += 0.05 * smoothstep(0.86, 1.0, facing); }
#include <opaque_fragment>`]] }) });
