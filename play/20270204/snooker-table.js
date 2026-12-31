// Pool Sniper, the snooker table: twelve feet long, dark polished wood on eight turned legs, green cloth, leather pockets with brass, the rests on their hooks under the rail, and the long lamp over it.
// Built from the very numbers the balls bounce on (`shape`: the names snooker-table-data.js exports, TABLE, POCKETS, CUSHIONS, TIPS, BALL, SPOTS), so a ball turns back where the rubber is seen.
// Metres; three.js axes: a place (x, y) on the table is (x, height, -y) here. Everything is worked out when it opens, nothing is loaded. How it is lit: snooker-light.js. What is invented: pool.md.
import * as THREE from 'three';
import { LAMP, lampColor, lampOver, lampUniforms, lit, PANEL_LIGHT } from './snooker-light.js';

const TAU = Math.PI * 2, f = (v) => Number(v).toFixed(5);
export const GROUND = -0.82; // the floor: the top of the rail stands 864 mm over it, as the book asks
export const BUILD = Object.freeze({ cushion: 0.0508, wood: 0.118, top: 0.044, floor: GROUND, corner: 0.105, frame: [-0.036, -0.27] }); // cushion, wood: how wide they are; top: of the rail over the cloth
export const COLORS = Object.freeze({ cloth: [0.0190, 0.128, 0.041], wood: [0.052, 0.0165, 0.0070], leather: [0.020, 0.0105, 0.007], brass: [0.78, 0.53, 0.22], ash: [0.42, 0.27, 0.13], case: [0.010, 0.0105, 0.012] }); // (linear light)
const IN = BUILD.cushion, OUT = IN + BUILD.wood, TOP = BUILD.top, linear = ([r, g, b]) => new THREE.Color(r, g, b);

/* ---------- small makers ---------- */
const noise = (seed) => () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x297a2d39 | 0; const v = Math.imul(seed ^ (seed >>> 13), 0x5bd1e995); return ((v ^ (v >>> 15)) >>> 0) / 4294967296; };
function field(w, h, random) { const g = new Float32Array(w * h).map(() => random()); return (x, y) => { const X = ((x % w) + w) % w, Y = ((y % h) + h) % h, i = Math.floor(X), k = Math.floor(Y), u = X - i, v = Y - k, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), I = (i + 1) % w, K = (k + 1) % h; return (g[k * w + i] * (1 - s) + g[k * w + I] * s) * (1 - t) + (g[K * w + i] * (1 - s) + g[K * w + I] * s) * t; }; }
const texture = (data, w, h) => { const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; };
// r: the wool's fibres, thousands of short hairs brushed one way (9 cm across); g: soft clouds; b: the grain of the wood, lines along x with their pores (a piece 0.6 m long and 0.15 m wide); a: 1
function grains() {
  const n = 512, data = new Uint8Array(n * n * 4), r = noise(29), a = field(n / 2, n / 4, r), a2 = field(n / 4, n / 2, r), c = field(8, 8, r), d = field(32, 32, r), w1 = field(4, 64, r), w2 = field(6, 256, r), w3 = field(48, 512, r), bend = field(3, 5, r), hair = new Float32Array(n * n), h = noise(41);
  for (let i = 0; i < 15000; i++) { let x = h() * n, y = h() * n, a = (h() + h() + h() - 1.5) * 0.8; const long = 5 + 16 * h() * h(), much = (h() - 0.5) * 0.5, bent = (h() - 0.5) * 0.05; for (let k = 0; k < long; k++) { hair[((y | 0) & 511) * n + ((x | 0) & 511)] += much * Math.sin(Math.PI * (k + 0.5) / long); x = (x + Math.cos(a) + n) % n; y = (y + Math.sin(a) + n) % n; a += bent; } }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = 4 * (y * n + x), along = 0.32 * a(x / 2, y / 4) + 0.16 * a2(x / 4, y / 2) + 0.24 * r() + 0.14 + 0.6 * hair[y * n + x]; data[k] = 255 * Math.min(1, Math.max(0, along)); data[k + 1] = 255 * (0.62 * c(x / 64, y / 64) + 0.38 * d(x / 16, y / 16));
    const v = y + 26 * (bend(x / 170.667, y / 102.4) - 0.5), ring = w1(x / 128, v / 8), line = w2(x / 85.333, v / 2), pore = w3(x / 10.667, y); data[k + 2] = 255 * Math.min(1, Math.max(0, 0.46 * ring + 0.38 * line + 0.24 * (1 - (pore > 0.80 ? (pore - 0.80) * 4 : 0)))); data[k + 3] = 255;
  }
  return texture(data, n, n);
}
const path = (points, kind = THREE.Shape) => { const s = new kind(); points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
const roundRect = (hx, hy, r, n = 10) => { const out = []; for (const [sx, sy, a] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const t = (a + i / n) * Math.PI / 2; out.push([sx * (hx - r) + r * Math.cos(t), sy * (hy - r) + r * Math.sin(t)]); } return out; };
const flat = (geometry) => geometry.rotateX(-Math.PI / 2);
function solid(positions, index, normals) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); g.setIndex(index); if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3)); else g.computeVertexNormals(); return g; }
export function merged(list) { // position, normal (and uv, where the first has it) of all in one
  const names = ['position', 'normal', 'uv'].filter((n) => list[0].attributes[n]), g = new THREE.BufferGeometry(), index = []; let base = 0;
  for (const one of list) { const n = one.attributes.position.count; if (one.index) for (const i of one.index.array) index.push(base + i); else for (let i = 0; i < n; i++) index.push(base + i); base += n; }
  for (const name of names) { const size = list[0].attributes[name].itemSize, all = new Float32Array(base * size); let at = 0; for (const one of list) { all.set(one.attributes[name].array, at); at += one.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(all, size)); }
  g.setIndex(index); for (const one of list) one.dispose(); return g;
}
// a section swept round a rounded rectangle: section is a list of runs, each a list of [how far out of hx and hy, height]; runs meet at a sharp edge
export function swept(hx, hy, r, runs, n = 14) {
  const list = runs.map((run) => {
    const positions = [], index = [], normals = [], rings = run.map(([out, y]) => roundRect(hx + out, hy + out, Math.max(0.002, r + out), n).map(([a, b]) => [a, y, -b])), N = rings[0].length;
    const slope = run.map((unused, i) => { const [a, b] = [run[Math.max(0, i - 1)], run[Math.min(run.length - 1, i + 1)]], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; }); // (going down the section with the outside on the right)
    rings.forEach((ring, k) => ring.forEach((p, i) => { const t = (Math.floor(i / (n + 1)) + (i % (n + 1)) / n) * Math.PI / 2, [o, u] = slope[k]; positions.push(...p); normals.push(Math.cos(t) * o, u, -Math.sin(t) * o); }));
    for (let k = 0; k + 1 < rings.length; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = k * N + i, b = k * N + j; index.push(a, a + N, b, b, a + N, b + N); }
    const g = solid(positions, index, normals), [p, q] = [[0, 1, 2].map((i) => new THREE.Vector3().fromBufferAttribute(g.attributes.position, g.index.array[i])), new THREE.Vector3().fromBufferAttribute(g.attributes.normal, g.index.array[0])], way = p[1].sub(p[0]).cross(p[2].sub(p[0])); // (whichever way the section was given, the outside shows)
    if (way.dot(q) < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const s = i[k]; i[k] = i[k + 1]; i[k + 1] = s; } } return g;
  }); return merged(list);
}
const tube = (from, to, r, sides = 10, r2 = r) => { const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to), d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), sides, 1); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())); a.add(b).multiplyScalar(0.5); g.translate(a.x, a.y, a.z); return g; };
export const turned = (points, sides) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides);

/* ---------- outlines ---------- */
// A rectangle whose sides are bitten by circles round the pockets, counter-clockwise. far: the circle's side away from the middle (for the wood round the hole), else the near one (for the cloth).
function bitten(pockets, hx, hy, radius, far) {
  const points = [], arc = (p, a, b) => { const to = p.angle + (far ? 0 : Math.PI), turn = (v) => Math.atan2(Math.sin(v), Math.cos(v)), from = turn(a - to), end = turn(b - to), n = 24; for (let i = 0; i <= n; i++) { const t = to + from + (end - from) * i / n; points.push([p.x + radius(p) * Math.cos(t), p.y + radius(p) * Math.sin(t)]); } };
  const pocket = (sx, sy) => { const p = pockets.find((o) => Math.sign(Math.round(o.x * 10)) === sx && Math.sign(o.y) === sy); return { x: p.x, y: p.y, hole: p.hole, angle: Math.atan2(p.oy, p.ox) }; };
  const onY = (p, y, side) => Math.atan2(y - p.y, side * Math.sqrt(Math.max(0, radius(p) ** 2 - (y - p.y) ** 2))), onX = (p, x, side) => Math.atan2(side * Math.sqrt(Math.max(0, radius(p) ** 2 - (x - p.x) ** 2)), x - p.x);
  let p = pocket(-1, -1); arc(p, onX(p, -hx, 1), onY(p, -hy, 1)); p = pocket(0, -1); arc(p, onY(p, -hy, -1), onY(p, -hy, 1)); p = pocket(1, -1); arc(p, onY(p, -hy, -1), onX(p, hx, 1));
  p = pocket(1, 1); arc(p, onX(p, hx, -1), onY(p, hy, -1)); p = pocket(0, 1); arc(p, onY(p, hy, 1), onY(p, hy, -1)); p = pocket(-1, 1); arc(p, onY(p, hy, 1), onX(p, -hx, -1));
  return points;
}
// The line of a cushion's nose from the wood at one pocket to the wood at the other: straight in the middle, round at both ends, and on into the pocket.
export function noseLine(nose, { TIPS, CUSHIONS }, deep = IN + 0.0015) {
  const t = [nose.tx, nose.ty], out = [-nose.nx, -nose.ny], end = (at, along) => { // along: from the end of the straight part toward the pocket
    const tip = TIPS.reduce((best, one) => (Math.hypot(one.x - at[0] - out[0] * one.round, one.y - at[1] - out[1] * one.round) < Math.hypot(best.x - at[0] - out[0] * best.round, best.y - at[1] - out[1] * best.round) ? one : best)), jaw = CUSHIONS.filter((c) => c.kind === 'jaw').reduce((best, one) => (Math.abs(Math.hypot(one.ax - tip.x, one.ay - tip.y) - tip.round) + Math.hypot(one.ax - at[0], one.ay - at[1]) < Math.abs(Math.hypot(best.ax - tip.x, best.ay - tip.y) - tip.round) + Math.hypot(best.ax - at[0], best.ay - at[1]) ? one : best));
    const from = [jaw.ax, jaw.ay], way = [jaw.tx, jaw.ty], by = Math.acos(Math.min(1, Math.max(-1, way[0] * along[0] + way[1] * along[1]))), n = Math.max(5, Math.round(by * 9)), points = [];
    for (let i = 1; i <= n; i++) { const a = by * i / n; points.push([tip.x + tip.round * (along[0] * Math.sin(a) - out[0] * Math.cos(a)), tip.y + tip.round * (along[1] * Math.sin(a) - out[1] * Math.cos(a))]); }
    const gone = (from[0] - at[0]) * out[0] + (from[1] - at[1]) * out[1], more = Math.max(0.001, (deep - gone) / Math.max(0.05, way[0] * out[0] + way[1] * out[1])); points.push([from[0] + way[0] * more, from[1] + way[1] * more]); return points;
  };
  const A = [nose.ax, nose.ay], B = [nose.bx, nose.by]; return [...end(A, [-t[0], -t[1]]).reverse(), A, B, ...end(B, t)];
}
// One cushion: pulled back under the nose down to the bed, a round nose, up to the wood
function cushion(nose, shape) {
  const line = noseLine(nose, shape), N = line.length, H = shape.TABLE.nose, out = [-nose.nx, -nose.ny], positions = [], index = [];
  const away = line.map((p, i) => { const q = line[Math.max(0, i - 1)], r = line[Math.min(N - 1, i + 1)], x = r[0] - q[0], y = r[1] - q[1], l = Math.hypot(x, y); return [-y / l, x / l]; }), sign = away[N >> 1][0] * out[0] + away[N >> 1][1] * out[1] > 0 ? 1 : -1;
  const section = [[0.0165, 0], [0.012, 0.007], [0.0062, 0.019], [0.0018, H - 0.0055], [0.0004, H - 0.0021], [0, H], [0.0004, H + 0.0018], [0.0018, H + 0.0033], [0.0048, H + 0.0042]];
  const lift = (x, y) => Math.max(0, TOP - 0.002 - H - 0.0042) * Math.min(1, Math.max(0, ((x - nose.ax) * out[0] + (y - nose.ay) * out[1] - 0.0052) / (IN - 0.0052))); // the top rises a little to the wood, and its round edge with it
  section.forEach(([back, up], k) => { for (let i = 0; i < N; i++) { const x = line[i][0] + away[i][0] * sign * back, y = line[i][1] + away[i][1] * sign * back; positions.push(x, up + lift(x, y) * Math.max(0, k - 4) / 4, -y); } });
  for (let k = 0; k + 1 < section.length; k++) for (let i = 0; i + 1 < N; i++) { const q = k * N + i; index.push(q, q + 1, q + N, q + 1, q + N + 1, q + N); }
  const top = (section.length - 1) * N, edge = []; for (let i = 0; i < N; i++) edge.push(new THREE.Vector2(positions[3 * (top + i)], -positions[3 * (top + i) + 2]));
  const g = solid(positions, index), n = g.attributes.normal, mid = 4 * N + (N >> 1); if (n.getX(mid) * nose.nx - n.getZ(mid) * nose.ny < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const s = i[k]; i[k] = i[k + 1]; i[k + 1] = s; } g.computeVertexNormals(); }
  // its top: one piece
  const up = [], face = []; for (const p of edge) up.push(p.x, H + 0.0042 + lift(p.x, p.y), -p.y);
  for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(edge, [])) { const s = (edge[b].x - edge[a].x) * (edge[c].y - edge[a].y) - (edge[b].y - edge[a].y) * (edge[c].x - edge[a].x); if (s > 0) face.push(a, b, c); else face.push(a, c, b); }
  const lie = g.attributes.normal; for (let i = 0; i < N; i++) lie.setXYZ(top + i, 0, 1, 0); return merged([g, solid(up, face, up.map((v, i) => (i % 3 === 1 ? 1 : 0)))]);
}
// A band round a pocket: section(share of the way round) gives a list of [radius, height].
function band(p, from, to, steps, section) {
  const positions = [], uv = [], index = [], N = section(0.5).length; let run = [0]; section(0.5).forEach((q, i, all) => { if (i) run.push(run[i - 1] + Math.hypot(q[0] - all[i - 1][0], q[1] - all[i - 1][1])); });
  for (let k = 0; k <= steps; k++) { const u = k / steps, a = from + (to - from) * u; section(u).forEach(([r, h], i) => { positions.push(p.x + r * Math.cos(a), h, -(p.y + r * Math.sin(a))); uv.push((a - from) * p.hole, run[i]); }); }
  for (let k = 0; k < steps; k++) for (let i = 0; i + 1 < N; i++) { const q = k * N + i; index.push(q, q + N, q + 1, q + 1, q + N, q + N + 1); }
  const g = solid(positions, index); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}

/* ---------- all of it ---------- */
export function makeSnookerTable({ scene, own, shape, lowTier = false, small = false }) {
  const { TABLE, POCKETS, CUSHIONS, BALL, SPOTS } = shape, HX = TABLE.halfLength, HY = TABLE.halfWidth, radius = BALL.radius, uniforms = lampUniforms(), group = new THREE.Group(); group.name = 'snooker table'; scene.add(group);
  const grain = own(grains()), uGrain = { value: grain }, put = (geometry, material, name, more = {}) => { const m = new THREE.Mesh(own(geometry), material); m.name = name; m.receiveShadow = true; Object.assign(m, more); group.add(m); return m; };
  const noses = CUSHIONS.filter((c) => c.kind === 'nose'), bare = (g) => { g.deleteAttribute('uv'); return g; };

  /* the cloth: bed, the edge that falls into the pockets, cushions */
  const nearNose = noses.map((c) => `d = min(d, length(p - clamp(dot(p - vec2(${f(c.ax)}, ${f(c.ay)}), vec2(${f(c.tx)}, ${f(c.ty)})), 0.0, ${f(c.length)}) * vec2(${f(c.tx)}, ${f(c.ty)}) - vec2(${f(c.ax)}, ${f(c.ay)})));`).join(' ');
  const clothMaterial = own(lit(new THREE.MeshStandardMaterial({ color: linear(COLORS.cloth), roughness: 1, metalness: 0, envMapIntensity: 0 }), { radius, uniforms, more: { uGrain },
    head: `uniform sampler2D uGrain; float noseFar(vec2 p) { float d = 1.0; ${nearNose} return d; } float drawn(float far, float half_, float px) { return clamp((half_ - far) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half_ / px); }`,
    color: /* glsl */`vec2 at = vec2(vAt.x, -vAt.z); float bed = step(vAt.y, 0.003), px = length(fwidth(vAt)) * 0.72; vec2 wool = (abs(face.y) > 0.6 ? at : vec2(at.x + at.y, vAt.y * 1.4));
      vec4 fibre = texture2D(uGrain, wool / 0.09), cloud = texture2D(uGrain, wool * 0.7 + 0.31); float hair = (fibre.r - 0.5) * 1.25;
      diffuseColor.rgb *= 1.0 + 0.55 * hair + 0.05 * (cloud.g - 0.5);
      // the baulk-line, the D and the six spots
      float line = drawn(abs(at.x - ${f(TABLE.baulk)}), 0.0014, px) * step(abs(at.y), ${f(HY)}); vec2 fromD = at - vec2(${f(TABLE.baulk)}, 0.0); line = max(line, drawn(abs(length(fromD) - ${f(TABLE.d)}), 0.0014, px) * step(fromD.x, 0.0));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.58) * (1.0 + 0.4 * hair), line * bed * 0.72);
      float spot = 9.0; ${Object.values(SPOTS).map(([x, y]) => `spot = min(spot, length(at - vec2(${f(x)}, ${f(y)})));`).join(' ')} diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.018, 0.014), drawn(spot, 0.0042, px) * bed * 0.85);`,
    under: /* glsl */`// the nap runs from the baulk end to the top: seen along it the wool is a little lighter, seen flat it catches the light
      float rim = pow(1.0 - clamp(dot(seenN, seenV), 0.0, 1.0), 3.0), nap = dot(normalize(seenV.xz + 1e-5), vec2(-1.0, 0.0)); lampLeft *= 1.0 + bed * 0.10 * nap * (1.0 - seenV.y) + 0.42 * rim;
      float fromNose = noseFar(at), dip = bed * exp(-fromNose / 0.013); lampLeft *= (1.0 - 0.36 * dip) * mix(1.0, left.y, 0.45); openLeft *= 1.0 - 0.7 * dip; lampShine = 0.0; lampLeft *= 1.0 - 0.34 * (1.0 - bed) * smoothstep(0.55, 0.95, seenN.y) * smoothstep(0.022, 0.050, fromNose); // (round what touches it, and where the cushion goes under the wood)
      float hole = 9.0; ${POCKETS.map((p) => `hole = min(hole, length(at - vec2(${f(p.x)}, ${f(p.y)})) - ${f(p.hole)});`).join(' ')} float brink = bed * (1.0 - smoothstep(-0.004, 0.016, hole)); lampLeft *= 1.0 - 0.45 * brink;
      float down = clamp(-vAt.y / 0.022, 0.0, 1.0); lampLeft *= 1.0 - 0.75 * down;
      reflectedLight.indirectDiffuse += diffuseColor.rgb * COLOR_BACK * (1.0 - bed) * smoothstep(0.6, -0.4, seenN.y) * lampUp(vec3(vAt.x, 0.0, vAt.z)) * openLeft; // the bed lights the cushions from below`.replace('COLOR_BACK', `(vec3(${COLORS.cloth.map((v) => f(v * LAMP.radiance)).join(', ')}) + 0.02)`),
  }));
  const roll = 0.006, bed = bare(flat(new THREE.ShapeGeometry(path(bitten(POCKETS, HX + IN + 0.004, HY + IN + 0.004, (p) => p.hole + roll, false)))));
  const lips = POCKETS.map((p) => { const middle = Math.atan2(p.oy, p.ox) + Math.PI; return bare(band(p, middle - 1.02, middle + 1.02, 30, () => [0, 1, 2, 3, 4, 5].map((i) => { const a = i / 5 * Math.PI / 2; return [p.hole + roll * (1 - Math.sin(a)), -roll * (1 - Math.cos(a))]; }).concat([[p.hole, -0.024]]))); });
  put(merged([bed, ...lips, ...noses.map((n) => cushion(n, shape))]), clothMaterial, 'cloth');

  /* the wood: the rails, and under them the frame, the blocks and the turned legs. French polished: the grain below, the lamp mirrored on top */
  const lipWide = 0.0235, wide = (p) => p.hole + 0.0125, edge = OUT - 0.013, woodMaterial = own(lit(new THREE.MeshStandardMaterial({ color: linear(COLORS.wood), roughness: 0.42, metalness: 0, envMapIntensity: 0.9 }), { radius, uniforms, more: { uGrain }, coat: 1,
    head: 'uniform sampler2D uGrain;',
    color: /* glsl */`vec2 over = abs(vAt.xz) - vec2(${f(HX)}, ${f(HY)}); bool side = over.x > over.y; float leg = step(vAt.y, ${f(BUILD.frame[1] + 0.002)}); // along each board; up and down on the legs
      vec2 grainAt = leg > 0.5 ? vec2(vAt.y, atan(vAt.x, vAt.z) * 0.1 + vAt.x + vAt.z) : side ? vec2(vAt.z, vAt.x + vAt.y) : vec2(vAt.x, vAt.z + vAt.y); float board = side ? 0.37 * sign(vAt.x) : 0.61 * sign(vAt.z) + 0.23 * sign(vAt.x) * step(abs(vAt.z), 9.0);
      float vein = texture2D(uGrain, grainAt / vec2(0.62, 0.15) + board).b, broad = texture2D(uGrain, grainAt / vec2(1.7, 0.5) + board * 1.7).b; diffuseColor.rgb *= 0.62 + 0.66 * vein * (0.55 + 0.9 * broad); diffuseColor.g *= 0.86 + 0.3 * vein; float pores = texture2D(uGrain, grainAt / vec2(0.21, 0.042) + board * 0.7).b; diffuseColor.rgb *= 1.0 + 0.55 * (pores - 0.52);
      float mitre = abs(over.x - over.y); diffuseColor.rgb *= 1.0 - 0.6 * (1.0 - smoothstep(0.0004, 0.0016 + px_(vAt), mitre)) * step(0.0, over.x) * step(0.0, vAt.y);`.replace('px_(vAt)', 'length(fwidth(vAt)) * 0.6'),
    rough: 'roughnessFactor += 0.25 * (vein - 0.5);',
    bend: `{ vec2 o = abs(vAt.xz) - vec2(${f(HX)}, ${f(HY)}); float u = (max(o.x, o.y) - ${f(IN)}) / ${f(BUILD.wood)}; if (seenN.y > 0.95) coatN += (o.x > o.y ? vec3(sign(vAt.x), 0.0, 0.0) : vec3(0.0, 0.0, sign(vAt.z))) * (0.34 * pow(u, 3.0) - 0.26 * pow(1.0 - u, 5.0)) + 0.006 * (vein - 0.5) + 0.004 * (pores - 0.52); }`, // (the boards are planed a little round toward both edges)
    under: /* glsl */`float low = vAt.y - ${f(BUILD.frame[0])}; float deep = low < 0.0 ? clamp(0.30 + 0.5 * exp(low / 0.05), 0.0, 1.0) : 1.0; // under the overhanging rail the lamp hardly reaches; the floor sends a little back
      vec2 past = abs(vAt.xz) - vec2(${f(HX + OUT)}, ${f(HY + OUT)}); float inside_ = low < 0.0 ? 1.0 : 0.0; lampLeft *= mix(1.0, 0.34 * smoothstep(0.0, -0.6, low) + 0.09, inside_); reflectedLight.indirectDiffuse += max(inside_, 0.55 * smoothstep(0.5, -0.2, seenN.y)) * diffuseColor.rgb * vec3(3.9, 3.6, 3.5) * max(0.0, 0.62 - 0.38 * seenN.y) * clamp(1.0 - 0.5 * step(0.5, -seenN.y), 0.0, 1.0) * smoothstep(-0.35, 0.02, max(past.x, past.y) + 0.10); lampShine *= mix(1.0, 0.10, inside_); openLeft *= mix(1.0, 0.55 * deep, inside_);`,
  }));
  const top = path(roundRect(HX + edge, HY + edge, BUILD.corner - 0.013)); top.holes.push(path(bitten(POCKETS, HX + IN, HY + IN, wide, true).reverse(), THREE.Path)); const board = bare(flat(new THREE.ShapeGeometry(top))); board.translate(0, TOP, 0);
  const round = (from, to, a, b, n) => Array.from({ length: n + 1 }, (unused, i) => { const t = a + (b - a) * i / n; return [from[0] + (to[0] - from[0]) * Math.sin(t), from[1] + (to[1] - from[1]) * (1 - Math.cos(t))]; });
  const rim = swept(HX, HY, BUILD.corner - OUT, [[...round([edge, TOP], [OUT, TOP - 0.013], 0, Math.PI / 2, 5), [OUT, -0.004], [OUT - 0.002, -0.012], [OUT - 0.010, -0.020]], [[OUT - 0.010, -0.020], [OUT - 0.018, -0.024], [OUT - 0.026, -0.034]], [[OUT - 0.026, -0.036], [0.092, -0.036]], [[0.092, -0.036], [0.092, -0.052], [0.086, -0.062], [0.078, -0.066]], [[0.078, -0.066], [0.078, -0.222]], [[0.078, -0.222], [0.088, -0.230], [0.091, -0.242], [0.088, -0.254], [0.080, -0.262]], [[0.080, -0.270], [-0.3, -0.270]]]);
  const ends = noses.flatMap((n) => { const l = noseLine(n, shape); return [l[0], l[l.length - 1]]; }), reach = (p) => Math.max(...ends.filter((e) => Math.hypot(e[0] - p.x, e[1] - p.y) < 0.12).map((e) => { const a = Math.atan2(e[1] - p.y, e[0] - p.x) - Math.atan2(p.oy, p.ox); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); })); // how far round the leather goes: to the ends of the cushions
  const inner = POCKETS.map((p) => { const middle = Math.atan2(p.oy, p.ox), half = reach(p), g = band(p, middle - half, middle + half, 32, () => [[wide(p), TOP], [wide(p), -0.03]]), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) + 1); return g; });
  const LEGS = [-0.93, -0.31, 0.31, 0.93].flatMap((x) => [-1, 1].map((z) => [x * HX, z * (HY - 0.035)])), foot = BUILD.floor, headY = BUILD.frame[1] - 0.10;
  const legSection = [[0.001, 0], [0.050, 0], [0.056, 0.012], [0.054, 0.028], [0.040, 0.042], [0.037, 0.058], [0.052, 0.070], [0.057, 0.080], [0.052, 0.091], [0.036, 0.100], [0.033, 0.122], [0.040, 0.165], [0.052, 0.220], [0.066, 0.280], [0.077, 0.328], [0.079, 0.350], [0.072, 0.368], [0.058, 0.380], [0.066, 0.390], [0.082, 0.400], [0.085, 0.412], [0.080, 0.424], [0.072, 0.430]].map(([r, y]) => [r, foot + y * (headY - foot) / 0.43]);
  const legs = LEGS.flatMap(([x, z]) => { const l = bare(turned(legSection, small ? 14 : 24)); l.translate(x, 0, z); const b = swept(0.078, 0.078, 0.008, [[[0, BUILD.frame[1] + 0.004], [0, headY]], [[0, headY], [-0.07, headY]]], 2); b.translate(x, 0, z); return [l, b]; });
  put(merged([board, rim, ...legs]), woodMaterial, 'wood');

  /* the pockets: leather over the edge of the wood, stitched; a leather bag; three brass rails under each, on which the balls lie */
  const leather = own(lit(new THREE.MeshStandardMaterial({ color: linear(COLORS.leather), roughness: 0.46, side: THREE.DoubleSide, envMapIntensity: 0.8 }), { radius, uniforms, more: { uGrain }, uv: true,
    head: 'uniform sampler2D uGrain;',
    color: /* glsl */`vec4 hide = texture2D(uGrain, vMap * 7.0); diffuseColor.rgb *= 0.62 + 0.8 * hide.g * (0.6 + 0.8 * hide.r); float seam = step(0.0, vAt.y) * (1.0 - smoothstep(0.0005, 0.0011, abs(vMap.y - 0.0735))) * step(0.36, fract(vMap.x / 0.0052)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.17, 0.10, 0.05), seam * 0.8);`,
    rough: 'roughnessFactor += 0.28 * (hide.r - 0.5);',
    under: 'float bag = clamp(-vAt.y / 0.09, 0.0, 1.0); reflectedLight.indirectDiffuse += bag * step(0.0, dot(seenN.xz, vAt.xz)) * diffuseColor.rgb * vec3(1.6, 1.5, 1.5); lampLeft *= mix(1.0, 0.10, sqrt(bag)); openLeft *= 1.0 - 0.8 * bag; lampShine *= 1.0 - bag;',
  }));
  const lipOf = (p) => { const middle = Math.atan2(p.oy, p.ox), half = reach(p); return band(p, middle - half, middle + half, 56, () => lipSection(p)); };
  const lipSection = (p) => { const H = TOP + 0.0045, h = p.hole; return [[h + 0.003, -0.05], [h + 0.0012, -0.004], [h + 0.0006, H - 0.0130], [h + 0.0014, H - 0.0068], [h + 0.0040, H - 0.0022], [h + 0.0080, H - 0.0002], [h + 0.0125, H], [h + 0.0175, H - 0.0007], [h + 0.0212, H - 0.0024], [h + lipWide, H - 0.0062]]; };
  const welt = (p, a) => { // a round welt sewn over each end of the leather, where it meets the cushion
    const line = [[p.hole + 0.002, -0.026], ...lipSection(p).slice(1), [p.hole + lipWide + 0.003, TOP - 0.006]], n = 8, wideAt = (i) => (i === 0 ? 0.0066 : i === 1 ? 0.0058 : i === line.length - 1 ? 0.0004 : i === line.length - 2 ? 0.0030 : 0.0046), positions = [], uv = [], index = [], c = Math.cos(a), s = Math.sin(a);
    line.forEach(([r, y], i) => { const q = line[Math.max(0, i - 1)], e = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(e[0] - q[0], e[1] - q[1]), nr = (e[1] - q[1]) / l, ny = -(e[0] - q[0]) / l; for (let k = 0; k <= n; k++) { const t = k / n * TAU, o = Math.cos(t) * wideAt(i), w = Math.sin(t) * wideAt(i), R = r + nr * o; positions.push(p.x + R * c - w * s, y + ny * o, -(p.y + R * s + w * c)); uv.push(k * 0.002, 1 + i * 0.006); } });
    for (let i = 0; i + 1 < line.length; i++) for (let k = 0; k < n; k++) { const q = i * (n + 1) + k; index.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } const g = solid(positions, index); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; };
  const bagOf = (p) => { const g = band(p, 0, TAU, 32, () => [[p.hole + 0.0008, -0.016], [p.hole + 0.0005, -0.05], [p.hole - 0.002, -0.09], [p.hole - 0.008, -0.125], [p.hole - 0.020, -0.150], [p.hole - 0.038, -0.163], [0.0004, -0.167]].reverse().concat([[p.hole + 0.0008, -0.0255], [p.hole + 0.034, -0.026]]).reverse()), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, u.getY(i) + 1); return g; };
  put(merged([...POCKETS.map(lipOf), ...POCKETS.map(bagOf), ...POCKETS.flatMap((p) => [-1, 1].map((q) => welt(p, Math.atan2(p.oy, p.ox) + q * (reach(p) - 0.01)))), ...inner]), leather, 'pockets');
  const brassMaterial = own(lit(new THREE.MeshStandardMaterial({ color: linear(COLORS.brass), roughness: 0.34, metalness: 0.86, envMapIntensity: 1.6 }), { radius, uniforms, balls: false, under: 'if (vAt.y < 0.0) { lampLeft *= 0.30; lampShine *= 0.22; }' })), brass = [];
  for (const p of POCKETS) {
    const middle = Math.atan2(p.oy, p.ox), half = reach(p) - 0.06; brass.push(bare(band(p, middle - half, middle + half, 40, () => [[p.hole + lipWide - 0.0012, TOP - 0.001], [p.hole + lipWide - 0.0008, TOP + 0.0013], [p.hole + lipWide + 0.0006, TOP + 0.0019], [p.hole + lipWide + 0.0022, TOP + 0.0015], [p.hole + lipWide + 0.0028, TOP - 0.0005]])));
    const sx = p.kind === 'corner' ? -Math.sign(p.x) : 1, z = -Math.sign(p.y) * (HY + 0.116), x = p.x; for (const i of [0, 1, 2]) brass.push(tube([x + sx * (p.hole + 0.012), -0.125 - (i === 1 ? 0.018 : 0), z + (i - 1) * 0.021], [x + sx * 0.40, -0.168 - (i === 1 ? 0.018 : 0), z + (i - 1) * 0.021], 0.0033, 6)); // (the balls lie on three rails outside the frame)
    brass.push(tube([x + sx * 0.40, -0.150, z - 0.024], [x + sx * 0.40, -0.150, z + 0.024], 0.0045, 6), tube([x + sx * 0.38, -0.190, z], [x + sx * 0.38, -0.105, z * (HY + 0.082) / (HY + 0.116)], 0.0038, 6));
  }

  /* the rests, on brass hooks along the window side: a cross and a spider, and the long one under them */
  const ash = own(lit(new THREE.MeshStandardMaterial({ color: linear(COLORS.ash), roughness: 0.35, envMapIntensity: 0.8 }), { radius, uniforms, balls: false, coat: 0.6, under: 'lampLeft *= 0.24; openLeft *= 0.8; lampShine *= 0.2;' })), poles = [], wall = HY + 0.102;
  for (const [y, from, to, head] of [[-0.098, -1.56, -0.15, 'cross'], [-0.205, -1.46, 0.98, 'spider']]) for (const side of [1]) {
    const z = side * wall; poles.push(tube([from, y, z], [to, y, z], 0.0125, 10, 0.0078)); brass.push(tube([to, y, z], [to + 0.035, y, z], 0.0085, 8));
    if (head === 'cross') for (const a of [0.7, 2.44]) brass.push(tube([to + 0.03, y - 0.032 * Math.sin(a), z - 0.032 * Math.cos(a)], [to + 0.03, y + 0.032 * Math.sin(a), z + 0.032 * Math.cos(a)], 0.0035, 6)); else for (const [a, b] of [[-0.05, 0.045], [0, 0.055], [0.05, 0.045]]) brass.push(tube([to + 0.03, y - 0.04, z + a * 0.6], [to + 0.03, y + b * 0.5, z + a * 0.25], 0.0032, 6));
    for (const x of [from + 0.25, to - 0.28]) brass.push(tube([x, y - 0.014, z], [x, y - 0.014, z - side * 0.03], 0.0032, 6), tube([x, y - 0.014, z], [x, y + 0.012, z + side * 0.013], 0.0032, 6));
  }
  put(merged(brass.map((g) => bare(g))), brassMaterial, 'brass'); put(merged(poles.map((g) => bare(g))), ash, 'rests');

  /* the lamp: twelve bright panels in a flat black case of six pieces; on its back two steel bars, the twelve boxes that feed the panels, a cable; hung on four wires */
  const lamp = new THREE.Group(); lamp.name = 'lamp'; scene.add(lamp); const caseMaterial = own(new THREE.ShaderMaterial({ transparent: true, dithering: true, uniforms: { uSeen: { value: 1 } }, vertexShader: 'varying vec3 vAt, vN; void main() { vAt = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `#include <common>\n#include <dithering_pars_fragment>\nvarying vec3 vAt, vN; uniform float uSeen; void main() { vec3 n = normalize(vN), v = normalize(cameraPosition - vAt); float down = max(0.0, -n.y), rim = pow(1.0 - abs(dot(n, v)), 4.0), low = (vAt.y - ${f(LAMP.y - 0.05)}) / ${f(LAMP.deep)}; vec2 e = abs(vAt.xz) - vec2(${f(LAMP.a)}, ${f(LAMP.b)}); float inner = step(max(e.x, e.y), 0.002) * down;\n vec3 c = vec3(0.0060, 0.0066, 0.0085) * (0.7 + 0.5 * n.y) + vec3(0.010, 0.013, 0.020) * rim + vec3(0.020, 0.018, 0.014) * inner + vec3(0.014, 0.015, 0.012) * down + vec3(0.010, 0.009, 0.007) * exp(-low * 9.0) * (1.0 - abs(n.y));
 float back = step(${f(LAMP.y + LAMP.deep - 0.004)}, vAt.y), above = step(${f(LAMP.y + LAMP.deep + 0.004)}, vAt.y), lid = back * (1.0 - above) * step(0.9, n.y); vec3 r = reflect(-v, n); // satin black: it takes on the blue of the wall behind it
 c += back * (vec3(0.0026, 0.0068, 0.020) * smoothstep(-0.1, 0.9, -r.x) * (0.22 + 1.9 * pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 1.5)) + above * vec3(0.0085, 0.0095, 0.012) * (0.55 + 0.45 * n.y));
 vec2 cell = vec2(${f(2 * LAMP.a / LAMP.many[0])}, ${f(2 * LAMP.b / LAMP.many[1])}), in_ = vAt.xz - (floor(vAt.xz / cell - 0.5 * mod(vec2(${f(LAMP.many[0])}, ${f(LAMP.many[1])}), 2.0)) + 0.5) * cell; float px = fwidth(vAt.x) + fwidth(vAt.z) + 1e-5, seam = 0.5 * cell.x - abs(in_.x), slot = max(abs(abs(in_.y) - 0.20) - 0.007, abs(in_.x) - 0.17);
 c *= 1.0 - 0.75 * lid * clamp((0.005 - seam) / px + 0.5, 0.0, 1.0); c += lid * vec3(0.150, 0.108, 0.058) * clamp(0.5 - slot / px, 0.0, 1.0) * min(1.0, 0.014 / px) + lid * vec3(0.0060, 0.0045, 0.0026) * exp(-max(slot, 0.0) / 0.045); // a little of its light comes out of the slots for the air
 gl_FragColor = vec4(c, uSeen);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <dithering_fragment>\n}` }));
  const boxes = [swept(LAMP.a + 0.045, LAMP.b + 0.045, 0.02, [[[-0.012, LAMP.y + LAMP.deep], [0, LAMP.y + LAMP.deep - 0.012], [0, LAMP.y - 0.05]], [[0, LAMP.y - 0.05], [-0.010, LAMP.y - 0.05], [-0.045, LAMP.y + 0.002]]], 3)]; const lid = bare(new THREE.PlaneGeometry(2 * LAMP.a + 0.068, 2 * LAMP.b + 0.068)); lid.rotateX(-Math.PI / 2); lid.translate(0, LAMP.y + LAMP.deep, 0); boxes.push(lid); const under = bare(new THREE.PlaneGeometry(2 * LAMP.a, 2 * LAMP.b)); under.rotateX(Math.PI / 2); under.translate(0, LAMP.y + 0.004, 0); boxes.push(under);
  for (const x of [-1, 1]) for (const z of [-1, 1]) boxes.push(bare(tube([x * LAMP.a * 0.8, LAMP.y + LAMP.deep, z * LAMP.b * 0.8], [x * LAMP.a * 0.8, 6.2, z * LAMP.b * 0.8], 0.007, 6)));
  { const top = LAMP.y + LAMP.deep, wide = 2 * LAMP.a / LAMP.many[0], put = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); boxes.push(bare(g)); };
    for (const z of [-1, 1]) { boxes.push(bare(tube([-LAMP.a * 0.97, top + 0.10, z * LAMP.b * 0.8], [LAMP.a * 0.97, top + 0.10, z * LAMP.b * 0.8], 0.024, 8))); for (let i = 0; i < LAMP.many[0]; i++) { const x = -LAMP.a + (i + 0.5) * wide; put(0.04, 0.10, 0.04, x, top + 0.05, z * LAMP.b * 0.8); put(0.30, 0.055, 0.15, x, top + 0.0275, z * LAMP.b * 0.5); } }
    for (const x of [-0.8, 0, 0.8]) boxes.push(bare(tube([x * LAMP.a, top + 0.145, -LAMP.b * 0.86], [x * LAMP.a, top + 0.145, LAMP.b * 0.86], 0.022, 8)));
    let last = null; for (let i = 0; i <= 14; i++) { const u = i / 14, p = [LAMP.a * (0.78 - 1.58 * u), top + 0.018, 0.05 * Math.sin(u * 9) + 0.03 * Math.sin(u * 23)]; if (last) boxes.push(bare(tube(last, p, 0.011, 5))); last = p; } boxes.push(bare(tube(last, [-LAMP.a * 0.8 + 0.02, top + 0.15, -LAMP.b * 0.78], 0.011, 5)), bare(tube([-LAMP.a * 0.8 + 0.02, top + 0.15, -LAMP.b * 0.78], [-LAMP.a * 0.8 + 0.02, 6.2, -LAMP.b * 0.8], 0.011, 5))); }
  const glow = own(new THREE.ShaderMaterial({ transparent: true, uniforms: { uSeen: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec2 vUv; uniform float uSeen; void main() { vec2 e = abs(vUv - 0.5) * 2.0; float edge = 1.0 - smoothstep(0.90, 1.0, max(e.x, e.y)); gl_FragColor = vec4(vec3(${lampColor().toArray().map(f).join(', ')}) * ${f(PANEL_LIGHT)} * mix(0.14, 0.20 + 0.92 * exp(-1.15 * dot(e, e) * dot(e, e)), edge), uSeen);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  const panels = []; for (let i = 0; i < LAMP.many[0]; i++) for (let k = 0; k < LAMP.many[1]; k++) { const g = new THREE.PlaneGeometry(2 * LAMP.panel[0], 2 * LAMP.panel[1]); g.rotateX(Math.PI / 2); g.translate(-LAMP.a + (2 * i + 1) * LAMP.a / LAMP.many[0], LAMP.y - 0.001, -LAMP.b + (2 * k + 1) * LAMP.b / LAMP.many[1]); panels.push(g); }
  const housing = new THREE.Mesh(own(merged(boxes)), caseMaterial), shine = new THREE.Mesh(own(merged(panels)), glow); housing.name = 'lamp case'; shine.name = 'lamp light'; shine.renderOrder = 1; lamp.add(housing, shine);
  const haze = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: glow.uniforms,
    vertexShader: `varying vec2 vUv; varying float vMuch; void main() { vUv = uv * 2.0 - 1.0; vec3 at = position, to = cameraPosition - at; float far = length(to), open = -to.y / far; vec4 mid = viewMatrix * vec4(at, 1.0); vMuch = smoothstep(0.02, 0.30, open) * open * 1.6 * smoothstep(0.3, 1.2, -mid.z); mid.xy += vUv * (0.42 + 0.16 * far); gl_Position = projectionMatrix * mid; if (vMuch <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }`,
    fragmentShader: 'varying vec2 vUv; varying float vMuch; uniform float uSeen; void main() { float d = length(vUv), v = exp(-d * d * 7.0) * 0.6 + 0.4 * exp(-d * 4.2); gl_FragColor = vec4(vec3(1.0, 0.88, 0.70) * 0.115 * uSeen * vMuch * v * smoothstep(1.0, 0.6, d), 1.0); }' })), spread = new THREE.BufferGeometry(), at = [], uv = [], ix = [];
  for (let i = 0; i < LAMP.many[0]; i++) for (let k = 0; k < LAMP.many[1]; k++) { const n = at.length / 3; for (const c of [[0, 0], [1, 0], [1, 1], [0, 1]]) { at.push(-LAMP.a + (2 * i + 1) * LAMP.a / LAMP.many[0], LAMP.y - 0.01, -LAMP.b + (2 * k + 1) * LAMP.b / LAMP.many[1]); uv.push(...c); } ix.push(n, n + 1, n + 2, n, n + 2, n + 3); } spread.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); spread.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); spread.setIndex(ix);
  const around = new THREE.Mesh(own(spread), haze); around.frustumCulled = false; around.name = 'lamp glare'; around.renderOrder = 2; lamp.add(around);
  let seen = 1; const showLamp = (v) => { v = Math.min(1, Math.max(0, v)); if (v === seen) return; seen = v; lamp.visible = v > 0.01; caseMaterial.uniforms.uSeen.value = glow.uniforms.uSeen.value = v; }; // from above it would hide the table

  /* three lights with shadow maps, for the launcher and for its shadow (snooker-light.js asks only their shadows) */
  const ONE = Math.PI * LAMP.radiance * lampOver(0, 0, 0) / [-1, 0, 1].reduce((a, k) => a + LAMP.y / Math.hypot(LAMP.y, k * LAMP.a * 0.5) ** 3, 0);
  const lights = [-1, 0, 1].map((k) => { const l = new THREE.SpotLight(lampColor(), ONE, 0, 1.2, 0.6, 2), size = lowTier || small ? 512 : 1024; l.position.set(k * LAMP.a * 0.5, LAMP.y, k * LAMP.b * 0.35); l.target.position.set(k * LAMP.a * 0.5, 0, k * LAMP.b * 0.35); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.camera.near = 0.4; l.shadow.camera.far = 3.2; l.shadow.bias = -0.0009; l.shadow.normalBias = 0.002; l.shadow.radius = size / 220; l.name = `lamp_${k + 1}`; scene.add(l, l.target); own(l); return l; });
  const sky = new THREE.HemisphereLight(0x0a0e18, new THREE.Color(...COLORS.cloth.map((v) => v * 1.1 + 0.012)), 1); scene.add(sky); // what the dark theatre and the cloth send back on the launcher
  return { group, lamp, showLamp, uniforms, lights, sky, radius, materials: { cloth: clothMaterial, wood: woodMaterial, leather, brass: brassMaterial, ash, grain }, set seen(v) { group.visible = v; } };
}
