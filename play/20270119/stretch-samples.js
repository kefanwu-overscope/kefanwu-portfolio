// STRETCH GOAL's samples, in the tester's own millimetres (X right, Y up from the bench, Z to the front; a strip's face lies in the plane X = 0):
// a woven strip whose yarns go one by one and which tears along them, clear LDPE film that necks, and the bamboo rod on its two supports.
// Each has show(pose, more): what the rules say of this picture. Drawn, not measured; the rod's bending and its torn ends are the project tour's
// (project-model-tour-materialTest-shapes and -rig, 20261227).
import { outline } from './stretch-core.js';

const JAW = 430, GAUGE = 100, HALF = 25.25 / 2, FILM_HALF = 25.31 / 2, HELD = 9; // the jaws' lower edge, the length between them, half a strip, how far it is drawn into them
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const chance = (i, seed) => { const x = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return x - Math.floor(x); };
const ROWS = 160, rowsNow = new Float32Array(2 * (ROWS + 1));
// the outline between its rows: [height over the lower jaw, width] at a share u of the length as cut
const outlineAt = (u, out) => { const x = clamp(u) * ROWS, i = Math.min(ROWS - 1, Math.floor(x)), f = x - i; out[0] = mix(rowsNow[2 * i], rowsNow[2 * i + 2], f); out[1] = mix(rowsNow[2 * i + 1], rowsNow[2 * i + 3], f); return out; };

// Thin round things that move: yarn ends, fibrils. put(points, radius, tone) between begin() and end().
function strands(T, own, material, most, along = 7, sides = 4) {
  const rings = along + 1, geometry = own(new T.BufferGeometry()), position = new Float32Array(3 * most * rings * sides), normal = new Float32Array(position.length), color = new Float32Array(position.length), index = [];
  for (let n = 0; n < most; n++) for (let i = 0; i < along; i++) for (let k = 0; k < sides; k++) { const a = (n * rings + i) * sides + k, b = (n * rings + i) * sides + (k + 1) % sides; index.push(a, b, a + sides, b, b + sides, a + sides); }
  geometry.setIndex(index); for (const [name, list] of [['position', position], ['normal', normal], ['color', color]]) geometry.setAttribute(name, new T.BufferAttribute(list, 3).setUsage(T.DynamicDrawUsage));
  const mesh = new T.Mesh(geometry, material); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = false; let used = 0; const ring = Array.from({ length: sides }, (unused, k) => [Math.cos(2 * Math.PI * k / sides), Math.sin(2 * Math.PI * k / sides)]);
  return { mesh, along,
    begin() { used = 0; },
    put(points, radius, tone, taper = 0.4, tip = tone) { // points: [x, y, z] * rings
      if (used >= most) return; let o = 3 * used * rings * sides; used++;
      for (let i = 0; i < rings; i++) {
        const a = 3 * Math.max(0, i - 1), b = 3 * Math.min(along, i + 1); let dx = points[b] - points[a], dy = points[b + 1] - points[a + 1], dz = points[b + 2] - points[a + 2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
        let ux = -dy, uy = dx, uz = 0; const m = Math.hypot(ux, uy); if (m < 0.05) { ux = 1; uy = 0; } else { ux /= m; uy /= m; } const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux, r = radius * (1 - (1 - taper) * (i / along) ** 2), pale = (i / along) ** 3;
        for (const [c, s] of ring) { const nx = ux * c + vx * s, ny = uy * c + vy * s, nz = uz * c + vz * s; position[o] = points[3 * i] + nx * r; position[o + 1] = points[3 * i + 1] + ny * r; position[o + 2] = points[3 * i + 2] + nz * r; normal[o] = nx; normal[o + 1] = ny; normal[o + 2] = nz; for (let c = 0; c < 3; c++) color[o + c] = tone[c] + (tip[c] - tone[c]) * pale; o += 3; }
      }
    },
    end() { geometry.setDrawRange(0, used * along * sides * 6); mesh.visible = used > 0; for (const name of ['position', 'normal', 'color']) geometry.attributes[name].needsUpdate = true; },
  };
}

// A strip in two halves that meet at the seam: each is a grid that hangs in its own jaw and bends along its middle once it is free.
function sheet(T, own, material, { rows, cols = 0, across = null }) {
  const at = across || Array.from({ length: cols + 1 }, (unused, k) => 2 * k / cols - 1), wide = at.length, count = (rows + 1) * wide, index = [], got = [0, 0], got2 = [0, 0];
  for (let i = 0; i < rows; i++) for (let k = 0; k < wide - 1; k++) { const a = i * wide + k; index.push(a, a + wide, a + 1, a + 1, a + wide, a + wide + 1); }
  const halves = [-1, 1].map((side) => {
    const geometry = own(new T.BufferGeometry()); geometry.setIndex(index); for (const [name, size] of [['position', 3], ['normal', 3], ['aFlat', 2], ['aState', 3]]) geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(count * size), size).setUsage(T.DynamicDrawUsage));
    const one = own(material.clone()); one.onBeforeCompile = material.onBeforeCompile; one.customProgramCacheKey = material.customProgramCacheKey; one.userData.side = { value: side }; const mesh = new T.Mesh(geometry, one); mesh.frustumCulled = false; return { side, mesh, geometry };
  });
  return { halves,
    // total: length now over length as cut, at: the seam, half: half the width as cut, over: mm it is drawn past the seam; open(-1..1): mm the lips of the tear
    // stand apart; keep: what is left of its length once it is free, angle: rad at its free end, free: how much of its width it has back
    lay({ side, geometry }, { total, at: seam, half, over, open = null, keep = 1, angle = 0, free = 0, slope = 0 }) {
      const { position, normal, aFlat, aState } = geometry.attributes, jaw = side < 0 ? 0 : total * GAUGE, long = Math.max(1, Math.abs(outlineAt(seam, got)[0] - jaw) * keep), first = -HELD / GAUGE, reach = (side < 0 ? seam : 1 - seam) + over / GAUGE; let x = 0, y = 0, last = 0;
      for (let i = 0; i <= rows; i++) {
        const v = first + (reach - first) * i / rows, u = side < 0 ? v : 1 - v, held = v < 0; let s = v * GAUGE, width = 1, stretched = 1; // s: mm from the jaw along the middle line
        if (!held) { outlineAt(u, got); s = Math.abs(got[0] - jaw) * keep; width = got[1]; outlineAt(u + 0.004, got2); const top = got2[0]; outlineAt(u - 0.004, got2); stretched = (top - got2[0]) / GAUGE / (clamp(u + 0.004) - clamp(u - 0.004)) * keep; }
        const phi = held ? 0 : angle * clamp(s / long) ** 1.6; if (!i) { y = jaw - side * s; } else { x += Math.sin(phi) * (s - last); y -= side * Math.cos(phi) * (s - last); } last = s; const share = mix(width, 1, free), away = (seam - u) * GAUGE;
        for (let k = 0; k < wide; k++) {
          const a = at[k], n = i * wide + k, apart = open ? open(a) * Math.exp(-Math.abs(away + slope * a * half) / 9) : 0; position.array[3 * n] = x; position.array[3 * n + 1] = y + side * apart; position.array[3 * n + 2] = a * half * share;
          normal.array[3 * n] = -Math.cos(phi); normal.array[3 * n + 1] = -side * Math.sin(phi); normal.array[3 * n + 2] = 0; aFlat.array[2 * n] = a * half; aFlat.array[2 * n + 1] = u * GAUGE; aState.array[3 * n] = stretched; aState.array[3 * n + 1] = share; aState.array[3 * n + 2] = v;
        }
      }
      for (const one of [position, normal, aFlat, aState]) one.needsUpdate = true;
    },
    // where a place of the strip as cut lies now: across and along in mm
    where({ geometry }, x, along, out) {
      const { position, aFlat } = geometry.attributes, row = (i) => aFlat.array[2 * i * wide + 1], up = row(rows) > row(0), half = aFlat.array[2 * (wide - 1)]; let a = 0, b = rows; while (b - a > 1) { const m = (a + b) >> 1; if ((row(m) < along) === up) a = m; else b = m; }
      const f = clamp((along - row(a)) / ((row(b) - row(a)) || 1)), to = (clamp(x / half, -1, 1) + 1) / 2 * (wide - 1), k = clamp(Math.floor(to), 0, wide - 2), g = to - k; for (let c = 0; c < 3; c++) { const v = (i, j) => position.array[3 * (i * wide + j) + c]; out[c] = mix(mix(v(a, k), v(a, k + 1), g), mix(v(b, k), v(b, k + 1), g), f); } return out;
    } };
}

/* ---------- what is written on a strip ---------- */
// White marker along the strip, as on the project's own specimens (their photographs are on its page): the letters are part of the cloth, so they grow long with it.
const LETTERS = { // strokes in a box one high, y down: [width, stroke, ...]; a stroke that begins with 'c' runs round its points
  M: [0.80, [0, 1, 0.08, 0, 0.35, 0.62, 0.66, 0.02, 0.72, 1]], D: [0.74, [0.08, 0.02, 0.05, 1], ['c', 0, 0.03, 0.44, 0.02, 0.72, 0.46, 0.52, 0.92, 0.02, 0.98]], T: [0.74, [0, 0.05, 0.72, 0], [0.37, 0.03, 0.34, 1]], L: [0.58, [0.05, 0, 0.02, 0.98, 0.52, 0.95]],
  P: [0.62, [0.06, 0, 0.03, 1], ['c', 0.02, 0.04, 0.50, -0.02, 0.62, 0.30, 0.40, 0.52, 0.05, 0.53]], E: [0.64, [0.55, 0, 0.06, 0.04, 0.03, 0.98, 0.56, 0.94], [0.05, 0.5, 0.44, 0.47]], 4: [0.66, [0.38, 0, 0.02, 0.62, 0.60, 0.60], [0.46, 0.34, 0.42, 1]], 5: [0.62, [0.52, 0.02, 0.12, 0.05, 0.08, 0.44], ['c', 0.08, 0.44, 0.46, 0.34, 0.62, 0.70, 0.40, 1, 0, 0.92]],
  '\u00b0': [0.36, ['c', 0.14, 0.02, 0.28, 0.02, 0.28, 0.24, 0.02, 0.26, 0.02, 0.03, 0.16, 0.02]], '-': [0.44, [0.02, 0.55, 0.34, 0.52]], 1: [0.24, [0.14, 0.02, 0.11, 1]],
}, ROWS_OF = ['MD-1', '45\u00b0-1', 'TD-1', 'LDPE-1'], MARK = { md: 0, bias: 1, td: 2, film: 3 };
const INK = /* glsl */`
uniform sampler2D uMarks; uniform float uMark;
float inkAt(vec2 flat_) { vec2 at = vec2((flat_.y - 13.0) / 58.0, 0.5 + flat_.x / 14.5); float ink = texture2D(uMarks, vec2(at.x, 1.0 - (uMark + 1.0 - clamp(at.y, 0.02, 0.98)) / 4.0)).r; return ink * step(0.0, at.x) * step(at.x, 1.0) * step(0.0, at.y) * step(at.y, 1.0); }
`;
let marksOf = null; // (one picture for the four strips of a visit)
function marks({ THREE: T, own }) {
  if (marksOf) return marksOf; const c = document.createElement('canvas'); c.width = c.height = 512; const pen = c.getContext('2d'); pen.fillStyle = '#000'; pen.fillRect(0, 0, 512, 512); pen.strokeStyle = '#fff'; pen.lineWidth = 11; pen.lineCap = pen.lineJoin = 'round';
  ROWS_OF.forEach((text, row) => { let x = 12; [...text].forEach((letter, n) => { const [wide, ...strokes] = LETTERS[letter], X = (v) => x + 84 * v, Y = (v, h) => 128 * row + 22 + 84 * v + 3 * Math.sin(2.1 * n + row) - 5 * h;
    for (const one of strokes) { const round = one[0] === 'c', p = round ? one.slice(1) : one; pen.beginPath(); pen.moveTo(X(p[0]), Y(p[1], p[0])); if (!round) for (let i = 2; i < p.length; i += 2) pen.lineTo(X(p[i]), Y(p[i + 1], p[i])); else { for (let i = 2; i < p.length - 2; i += 2) { const last = i >= p.length - 4, ex = last ? p[i + 2] : (p[i] + p[i + 2]) / 2, ey = last ? p[i + 3] : (p[i + 1] + p[i + 3]) / 2; pen.quadraticCurveTo(X(p[i]), Y(p[i + 1], p[i]), X(ex), Y(ey, ex)); } } pen.stroke(); }
    x += 84 * (wide + 0.13); }); });
  const map = own(new T.CanvasTexture(c)); map.anisotropy = 8; marksOf = map; own({ dispose() { marksOf = null; } }); return map;
}

/* ---------- the woven strip ---------- */
export const YARNS = 20, PITCH = 25.25 / YARNS;
const WEAVE = /* glsl */`
varying vec2 vFlat; varying vec3 vState; varying vec3 vAcross; varying vec3 vAlong;
uniform float uSide, uSeam, uSlope, uOpening, uFrom, uFrayed, uPale, uDiagonal; uniform vec4 uGone[12];${INK}
const float PITCH = ${PITCH.toFixed(5)}; const float COUNT = ${YARNS.toFixed(1)};
float weaveHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
`;
function weaveMaterial(ctx, uniforms) {
  const { THREE: T } = ctx, material = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62, metalness: 0, side: T.DoubleSide, alphaToCoverage: true });
  material.customProgramCacheKey = () => 'stretch-weave';
  material.onBeforeCompile = function compile(shader) {
    Object.assign(shader.uniforms, uniforms, { uSide: this.userData?.side || { value: 0 } });
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec2 aFlat; attribute vec3 aState; varying vec2 vFlat; varying vec3 vState; varying vec3 vAcross; varying vec3 vAlong;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFlat = aFlat; vState = aState; vAcross = normalMatrix * vec3(0.0, 0.0, 1.0); vAlong = normalMatrix * vec3(normal.y, -normal.x, 0.0);');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', `${WEAVE}\nvoid main() {`)
      .replace('#include <color_fragment>', /* glsl */`
      // which yarn is on top here: p counts the yarns that run along (or one way aslant), q the others
      float x = vFlat.x, y = vFlat.y; vec2 way = mix(vec2(x, y), vec2(x + y, y - x) * 0.70711, uDiagonal) / PITCH + vec2(COUNT * 0.5, 200.0);
      vec2 cell = floor(way), at = fract(way) - 0.5; vec2 grain = fwidth(way); float fine = 1.0 - smoothstep(0.32, 0.75, max(grain.x, grain.y));
      float near = exp(-pow((y - uSeam - uSlope * x) / 13.0, 2.0)), pale = uPale * near;
      float turn = mod(cell.x + cell.y, 2.0) < 0.5 ? 1.0 : -1.0;
      vec2 cover = mix(vec2(0.485 - 0.075 * pale, 0.485 / mix(1.0, vState.x, 0.55) - 0.03 * pale), vec2(0.47 - 0.05 * pale) , uDiagonal);
      // a yarn that has gone leaves its lane open
      float laneP = 0.0, laneQ = 0.0;
      for (int i = 0; i < 12; i++) { vec4 g = uGone[i]; if (g.z <= 0.0) continue; if (g.w < 0.5) { if (abs(cell.x - g.x) < 0.5 && abs(way.y - g.y) < g.z) laneP = 1.0; } else if (abs(cell.y - g.x) < 0.5 && abs(way.x - g.y) < g.z) laneQ = 1.0; }
      // the tear: every yarn parts at a height of its own; the yarns across fall out of the fringe
      float slice = floor(x / PITCH + COUNT * 0.5), own = uSeam + uSlope * (slice + 0.5 - COUNT * 0.5) * PITCH + (weaveHash(slice + 3.0) - 0.5) * 5.5 + (weaveHash(slice * 1.7 + 9.0) - 0.5) * 2.0, across = (uFrom > 0.0 ? 1.0 - (x / (PITCH * COUNT) + 0.5) : x / (PITCH * COUNT) + 0.5);
      float parted = step(across, uOpening); if (uSide * (y - own) < 0.0) discard;
      if (parted > 0.5 && abs(y - uSeam - uSlope * x) < 3.6 + 1.6 * weaveHash(floor(y) + slice)) laneQ = max(laneQ, 1.0 - uDiagonal);
      vec2 edge = 1.0 - smoothstep(cover - grain * 0.7, cover + grain * 0.7, abs(at)); edge *= vec2(1.0 - laneP, 1.0 - laneQ);
      vec2 round = sqrt(max(vec2(0.0), 1.0 - at * at / (cover * cover)));
      float overP = cos(3.14159 * at.y) * turn, overQ = -cos(3.14159 * at.x) * turn; float highP = 0.55 * round.x + 0.75 * overP, highQ = 0.55 * round.y + 0.75 * overQ;
      bool top = edge.y < 0.05 ? true : edge.x < 0.05 ? false : highP > highQ;
      float covers = max(edge.x, edge.y); covers = mix(mix(1.0, 0.86, pale) * (1.0 - max(laneP, laneQ) * 0.5), covers, fine);
      covers = max(covers, 1.0 - max(max(laneP, laneQ), smoothstep(0.10, 0.60, pale))); // (the cloth is coated: no light comes through it until the weave opens)
      vec2 slopeAt = top ? vec2(-at.x / (cover.x * cover.x) / max(0.35, round.x) * 0.5, -3.14159 * sin(3.14159 * at.y) * turn * 0.32) : vec2(3.14159 * sin(3.14159 * at.x) * turn * 0.32, -at.y / (cover.y * cover.y) / max(0.35, round.y) * 0.5);
      if (uDiagonal > 0.5) slopeAt = vec2(slopeAt.x - slopeAt.y, slopeAt.x + slopeAt.y) * 0.70711; slopeAt *= 0.55 * fine;
      float fibre = 0.5 + 0.5 * sin((top ? at.x * 26.0 + way.y * 5.0 : at.y * 26.0 + way.x * 5.0)); float deep = top ? overP : overQ;
      vec3 yarn = vec3(0.0150, 0.0156, 0.0180) * (0.72 + 0.45 * weaveHash(top ? cell.x : cell.y + 40.0)) * (0.80 + 0.35 * fibre * fine) * mix(1.0, 0.62 + 0.38 * smoothstep(-0.9, 0.7, deep), fine);
      yarn = mix(yarn, vec3(0.34, 0.36, 0.38), 0.66 * pale * (top ? 1.0 : 0.5));
      yarn = mix(yarn, vec3(0.70, 0.72, 0.74), inkAt(vFlat) * (0.80 + 0.20 * smoothstep(-0.5, 0.6, deep)) * (1.0 - 0.8 * max(laneP, laneQ)));
      diffuseColor.rgb = yarn; diffuseColor.a = covers;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n\tif (dot(normal, vViewPosition) < 0.0) normal = -normal;\n\tnormal = normalize(normal - (normalize(vAcross) * slopeAt.x + normalize(vAlong) * slopeAt.y));');
  }; return material;
}

export function fabric(ctx) {
  const { THREE: T, own } = ctx, group = new T.Group(), uniforms = { uSeam: { value: 50 }, uSlope: { value: 0 }, uOpening: { value: 0 }, uFrom: { value: 1 }, uFrayed: { value: 0 }, uPale: { value: 0 }, uDiagonal: { value: 0 }, uMarks: { value: marks(ctx) }, uMark: { value: 0 }, uGone: { value: Array.from({ length: 12 }, () => new T.Vector4()) } };
  const material = weaveMaterial(ctx, uniforms), cloth = sheet(T, own, material, { rows: 64, cols: 20 }), loose = strands(T, own, own(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })), 190, 8, 5);
  for (const half of cloth.halves) { half.mesh.castShadow = half.mesh.receiveShadow = true; group.add(half.mesh); } group.add(loose.mesh); group.position.y = JAW;
  let lanes = null, kept = ''; const P = [0, 0, 0], Q = [0, 0, 0], points = new Float32Array(3 * 9), dark = [0.034, 0.036, 0.041], worn = [0.13, 0.14, 0.15], torn = [0.30, 0.31, 0.33], bare = [0.55, 0.57, 0.60]; // (a yarn is pale where it has parted: the coating is black, the fibre is not)
  // which yarn each event takes: the outermost still whole at that edge, or one inside
  function plan(threads, diagonal, seam) { let low = 0, high = YARNS - 1; const taken = new Set(); return threads.map((one, i) => { const y = one.at * GAUGE; if (diagonal) { const side = Math.abs(one.across) === 1 ? one.across : (one.across > 0 ? 1 : -1), x = side * HALF, p = (x + y) * 0.70711 / PITCH + YARNS / 2, q = (y - x) * 0.70711 / PITCH + 200, family = i % 2, long = (5 + 6 * one.long); return family ? { family: 1, index: Math.floor(q), mid: p - side * long / 2, half: long / 2 + 0.6, side, inner: p - side * long } : { family: 0, index: Math.floor(p), mid: q + side * long / 2, half: long / 2 + 0.6, side, inner: q + side * long }; }
    let index; if (one.across === -1) index = low++; else if (one.across === 1) index = high--; else { index = Math.round((one.across * 0.36 + 0.5) * (YARNS - 1)); while (taken.has(index)) index++; } taken.add(index); return { family: 0, index, mid: y / PITCH + 200, half: 0, side: one.across === -1 ? -1 : one.across === 1 ? 1 : (one.across > 0 ? 1 : -1), long: 5 + 9 * one.long, edge: Math.abs(one.across) === 1 }; }); }
  // a loose end: from a place on the strip on in its yarn's direction, then curling out of the strip
  function tail(half, across, along, dir, long, curl, out, age, seed, radius = 0.5, tone = dark, taper = 0.55) {
    cloth.where(half, across, along, P); cloth.where(half, across + dir[0] * 0.8, along + dir[1] * 0.8, Q); let dx = P[0] - Q[0], dy = P[1] - Q[1], dz = P[2] - Q[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l; // (towards the free end)
    const n = loose.along, live = 1 - Math.exp(-age / 0.05) * Math.cos(age * 34), lean = curl * live, rise = out * live; let x = P[0] + 0.3, y = P[1], z = P[2]; points[0] = x; points[1] = y; points[2] = z;
    for (let i = 1; i <= n; i++) { const u = i / n, a = lean * u + 0.25 * Math.sin(5 * u + seed * 6.3), b = rise * u + 0.18 * Math.sin(4 * u + seed * 11), h = long / n; const ex = Math.sin(b), ez = Math.sin(a) * Math.cos(b), e = Math.cos(a) * Math.cos(b); x += h * (dx * e + ex); y += h * dy * e; z += h * (dz * e + ez); points[3 * i] = x; points[3 * i + 1] = y - 0.03 * (u * long) ** 2 * 0.12; points[3 * i + 2] = z; }
    loose.put(points, radius, tone, taper, tone === worn ? bare : torn);
  }
  return { group,
    // more: { age: s since it parted as the picture tells it, opening: how far the tear has run }
    show(state, pose, { age = 0, opening = 0, still = false, scale = 1 } = {}) {
      outline(state, ROWS, rowsNow); const diagonal = pose.material === 'bias', seam = pose.at * GAUGE, slope = diagonal ? 0.62 * -pose.side : 0, id = `${state.seed}|${state.round}|${pose.material}`; if (id !== kept) { kept = id; lanes = plan(pose.threads, diagonal, seam); }
      const u = uniforms; u.uSeam.value = seam; u.uSlope.value = slope; u.uOpening.value = opening * 1.001; u.uFrom.value = pose.side; u.uPale.value = pose.pale; u.uDiagonal.value = diagonal ? 1 : 0; u.uMark.value = MARK[pose.material] ?? 0; u.uFrayed.value = age;
      const parted = pose.gap > 0 || age > 0, fly = still ? 1 : 1 - Math.exp(-age / 0.05), swing = still ? 1 : 1 + 0.7 * Math.exp(-age / 0.16) * Math.cos(age * 26), total = pose.length / GAUGE;
      const notch = (a) => { const s = (pose.side > 0 ? 1 - a : 1 + a) / 2; return Math.max(0, opening * 1.02 - s) * 7 * (1 - fly) + 0.0001; };
      for (const half of cloth.halves) { const keep = parted ? 1 - pose.gap / pose.length : 1; cloth.lay(half, { total, at: pose.at, half: HALF, open: opening > 0 ? notch : null, slope, keep, angle: parted ? fly * swing * (half.side < 0 ? 0.50 : 0.34) : 0, free: parted ? 0.6 * fly : 0, over: 5 + Math.abs(slope) * HALF }); }
      loose.begin(); const { value: gone } = u.uGone; gone.forEach((v) => v.set(0, 0, 0, 0));
      pose.threads.forEach((one, i) => { const lane = lanes[i]; if (!one.gone || !lane || i >= 12) return; const run = still ? 1 : 1 - Math.exp(-one.age / 0.06), whole = parted && age > 0 && one.age < age + 0.02; if (whole) return; // (those that went with the rest belong to the fringe)
        const half = lane.long ? (lane.long * run) / PITCH / 2 : lane.half * run; gone[i].set(lane.index, lane.mid, half, lane.family);
        for (const way of lane.long ? [-1, 1] : [lane.family ? -lane.side : lane.side]) {
          let across, along, dir; const m = lane.mid + way * half;
          if (lane.family) { const p = m - YARNS / 2, q = lane.index + 0.5 - 200; across = (p - q) * PITCH * 0.70711; along = (p + q) * PITCH * 0.70711; dir = [way * 0.70711, way * 0.70711]; } else if (diagonal) { const p = lane.index + 0.5 - YARNS / 2, q = m - 200; across = (p - q) * PITCH * 0.70711; along = (p + q) * PITCH * 0.70711; dir = [-way * 0.70711, way * 0.70711]; } else { across = (lane.index + 0.5 - YARNS / 2) * PITCH; along = (m - 200) * PITCH; dir = [0, way]; }
          const own = along < seam + slope * across ? cloth.halves[0] : cloth.halves[1]; across = clamp(across, -HALF + 0.3, HALF - 0.3);
          const long = (lane.long || 9) * 1.25 * (0.45 + 0.55 * run) * (0.8 + 0.4 * chance(i, way + 5)), aside = lane.side * (0.9 + 0.8 * chance(i, way + 2)), up = 0.6 + 0.6 * chance(i, way + 3), old = still ? 9 : one.age; tail(own, across, along, dir, long, aside, up, old, chance(i, way + 4), 0.56); for (const n of [0, 1]) tail(own, across, along, dir, long * (0.62 + 0.3 * chance(i, way + 6 + n)), aside * (n ? 1.5 : 0.35), up * (n ? 0.7 : 1.4), old, chance(i, way + 8 + n), 0.2, worn, 0.5);
        } });
      if (opening > 0) for (const half of cloth.halves) for (let i = 0; i < YARNS; i++) { // the fringe: each yarn's end untwists
        const s = (pose.side > 0 ? 1 - (i + 0.5) / YARNS : (i + 0.5) / YARNS); if (s > opening) continue; const x = (i + 0.5 - YARNS / 2) * PITCH, h = half.side, e = seam + slope * x + (hash(i + 3) - 0.5) * 5.5 + (hash(i * 1.7 + 9) - 0.5) * 2, splay = h > 0 ? 7 : 1, count = scale > 0.5 ? 3 : 1;
        for (let n = 0; n < count; n++) { const k = splay * 100 + i * 5 + n; tail(half, x + (n - (count - 1) / 2) * 0.34, e + h * 0.6, diagonal ? [i % 2 ? 0.70711 : -0.70711, h * 0.70711] : [0, h], 1.8 + 5.2 * chance(k, 6) ** 1.5, (chance(k, 7) - 0.5) * 1.9, (chance(k, 8) - 0.35) * 1.3, still ? 9 : Math.max(0.02, age + 0.03), chance(k, 9), count > 1 ? 0.24 : 0.42, n === 1 ? worn : dark, 0.3); } }
      loose.end();
    } };
}
const hash = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); }; // (the shader's own)

/* ---------- the clear film ---------- */
export function film(ctx) {
  const { THREE: T, own } = ctx, group = new T.Group(), uniforms = { uSeam: { value: 50 }, uOpening: { value: 0 }, uFrom: { value: 1 }, uWarn: { value: 0 }, uMarks: { value: marks(ctx) }, uMark: { value: MARK.film } };
  const material = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.13, metalness: 0, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation });
  material.customProgramCacheKey = () => 'stretch-film';
  material.onBeforeCompile = function compile(shader) {
    Object.assign(shader.uniforms, uniforms, { uSide: this.userData?.side || { value: 0 } });
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec2 aFlat; attribute vec3 aState; varying vec2 vFlat; varying vec3 vState; varying vec3 vAcross;\nvoid main() {').replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvFlat = aFlat; vState = aState; vAcross = normalMatrix * vec3(0.0, 0.0, 1.0);');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', /* glsl */`varying vec2 vFlat; varying vec3 vState; varying vec3 vAcross; uniform float uSide, uSeam, uOpening, uFrom, uWarn; float filmClear, filmInk;${INK}
float filmHash(float n) { return fract(sin(n * 12.9898) * 43758.5453); } float filmNoise(float x) { float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(filmHash(i), filmHash(i + 1.0), f); }
void main() {`).replace('#include <color_fragment>', /* glsl */`
      float a = vFlat.x / ${FILM_HALF.toFixed(3)}, y = vFlat.y, own = uSeam + (filmNoise(a * 5.0 + 3.0) - 0.5) * 3.4 + (filmNoise(a * 17.0) - 0.5) * 1.1; if (uSide * (y - own) < 0.0) discard;
      float drawn = smoothstep(1.25, 2.6, vState.x), slope = fwidth(vState.x); // (stretched: thin, bright, finely lined along the pull)
      float shoulder = smoothstep(1.12, 1.55, vState.x) * (1.0 - smoothstep(2.0, 3.05, vState.x)), bands = 0.75 + 0.25 * sin(y * 7.0 + 2.0 * sin(a * 3.0));
      float rim = smoothstep(0.86, 1.0, abs(a)), torn = (1.0 - smoothstep(0.0, 0.9, abs(y - own))) * step(uFrom > 0.0 ? 0.5 - 0.5 * a : 0.5 + 0.5 * a, uOpening);
      float lines = pow(filmNoise(a * mix(9.0, 21.0, drawn) + 0.4 * sin(y * 0.05)), 3.0);
      float waist = uWarn * exp(-pow((y - uSeam) / 4.6, 2.0)), milk = clamp(0.86 * shoulder * bands + 0.22 * drawn + 1.05 * waist * (0.72 + 0.28 * lines) + 0.6 * torn, 0.0, 0.92), dark = 0.66 * rim + 0.20 * lines * (0.4 + drawn), ink = inkAt(vFlat) * mix(1.0, 0.72, drawn); milk = mix(milk, 1.12, ink); dark *= 1.0 - ink; filmInk = ink;
      filmClear = clamp(mix(0.15, 0.09, drawn) + milk * 0.72 + dark, 0.0, 0.92); filmClear = mix(filmClear, 0.97, ink);
      diffuseColor.rgb = mix(mix(vec3(0.36, 0.46, 0.52), vec3(0.035, 0.075, 0.105), clamp(dark / (0.12 + dark), 0.0, 1.0)), vec3(0.86, 0.91, 0.94), clamp(milk * 1.3, 0.0, 1.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.25), ink);`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
      if (dot(normal, vViewPosition) < 0.0) normal = -normal; // (its two halves are wound opposite ways)
      float wave = (filmNoise(a * 3.1 + y * 0.035 + 4.0) - 0.5) * 1.05 + (filmNoise(a * mix(8.0, 15.0, drawn) + 0.02 * y) - 0.5) * mix(0.35, 0.75, drawn) + 0.28 * sin(a * 2.4 + 0.045 * y);
      normal = normalize(normal + normalize(vAcross) * wave);`)
      .replace('#include <opaque_fragment>', /* glsl */`vec3 gloss = reflectedLight.directSpecular + reflectedLight.indirectSpecular; vec3 body = max(vec3(0.0), outgoingLight - gloss); gloss *= mix(0.22, 1.0, smoothstep(0.16, 0.62, dot(gloss, vec3(0.33)))); // (clear between narrow, sharp lights, not a glow all over)
      float shine = clamp(dot(gloss, vec3(0.33)) * 1.1, 0.0, 0.9); gl_FragColor = vec4(body * filmClear + gloss * mix(1.5, 1.9, drawn) + 0.6 * filmInk, clamp(filmClear + shine * 0.6, 0.0, 1.0));`);
  };
  const across = [-1, -0.965, -0.91, -0.83, ...Array.from({ length: 13 }, (unused, k) => -0.72 + 0.12 * k), 0.83, 0.91, 0.965, 1], foil = sheet(T, own, material, { rows: 130, across });
  for (const half of foil.halves) { half.mesh.renderOrder = 3; half.mesh.castShadow = false; group.add(half.mesh); } group.position.y = JAW;
  return { group,
    show(state, pose, { age = 0, opening = 0, still = false } = {}) {
      outline(state, ROWS, rowsNow); uniforms.uSeam.value = pose.at * GAUGE; uniforms.uOpening.value = opening; uniforms.uFrom.value = pose.side; uniforms.uWarn.value = Math.min(1, 1.7 * pose.waist);
      const parted = pose.gap > 0 || age > 0, fly = still ? 1 : 1 - Math.exp(-age / 0.09), swing = still ? 1 : 1 + 0.55 * Math.exp(-age / 0.22) * Math.cos(age * 15), total = pose.length / GAUGE, notch = (a) => { const s = (pose.side > 0 ? 1 - a : 1 + a) / 2; return Math.max(0, opening * 1.02 - s) * 11 * (1 - fly) + 0.0001; };
      for (const half of foil.halves) foil.lay(half, { total, at: pose.at, half: FILM_HALF, open: opening > 0 ? notch : null, keep: parted ? 1 - pose.gap / pose.length : 1, angle: parted ? fly * swing * (half.side < 0 ? 1.15 : 0.55) : 0, over: 3 });
    } };
}

/* ---------- the bamboo rod: the project tour's own bending and break ---------- */
const ROD = Object.freeze({ radius: 2.965, y: 354.965, long: 152.5 }), REACH = 36.685, ROLL = 7.965, ROUND = 72, RINGS = [1, 0.8, 0.58, 0.32];
const STATIONS = [0, 0.25, 0.5, 0.8, 1.2, 1.7, 2.3, 3, 4, 5.2, 7, 10, 14, 19, 25, 31, 37, 44, 60, 80, 100, 120, 140, ROD.long];
const sink = (fold) => REACH * Math.tan(fold) - ROLL * (1 / Math.cos(fold) - 1), brokenAt = (crack, up) => smooth((crack - (1 + up / ROD.radius) / 2) * 5);
function rodProfile({ bow, fold, crack }) {
  const r = ROD.radius, bend = 2.6, n = 12, c = Math.cos(fold), d = Math.sin(fold); let run = 0, rise = 0; for (let i = 0; i < n; i++) { const a = fold * smooth((i + 0.5) / n); run += Math.cos(a) * bend / n; rise += Math.sin(a) * bend / n; }
  const lift = fold ? bend * d - rise - (bend * c - run) * Math.tan(fold) : 0, high = r / c - sink(fold) + lift;
  return (s, up, side, half, out) => {
    const a = Math.abs(s), joined = brokenAt(crack, up), long = mix(5, 0.35, joined), arm = fold * mix(smooth(a / long), 1, joined); let x = run + (a - bend) * c, y = rise + (a - bend) * d;
    if (a < bend) { x = y = 0; for (let i = 0; i < n; i++) { const t = fold * smooth((i + 0.5) / n * a / bend); x += Math.cos(t) * a / n; y += Math.sin(t) * a / n; } }
    const elastic = a < REACH ? bow * (1 - 1.5 * a / REACH + 0.5 * (a / REACH) ** 3) : -1.5 * bow / REACH * (a - REACH), slope = a < REACH ? 1.5 * bow / REACH * (1 - (a / REACH) ** 2) : 1.5 * bow / REACH, turn = arm + slope * mix(smooth(a / 3), 1, joined), h = r - up;
    out[0] = (half || Math.sign(s) || 1) * (x + h * Math.sin(turn)); out[1] = high - elastic + y - h * Math.cos(turn); out[2] = side; return out;
  };
}
const fibres = Array.from({ length: ROUND }, (unused, i) => { const angle = i * 2 * Math.PI / ROUND, n = (seed) => chance(i, seed); return { up: ROD.radius * Math.cos(angle), side: ROD.radius * Math.sin(angle), grain: n(2) * (n(8) > 0.84 ? 0.35 : 1), split: n(4), phase: n(6) * 6.28 }; });
export function rod(ctx) {
  const { THREE: T, own } = ctx, group = new T.Group(), parts = [], wood = own(new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.26 })), torn = own(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }));
  for (const half of [0, -1, 1]) {
    const left = STATIONS.slice(1).reverse().map((x) => -x), rows = half === 0 ? [...left, ...STATIONS] : half < 0 ? [...left, 0] : STATIONS, count = rows.length * ROUND, face = RINGS.length * ROUND + 1, vertices = count + 2 * face, faces = [], color = new Float32Array(3 * vertices), geometry = own(new T.BufferGeometry());
    for (let i = 0; i < count - ROUND; i++) { const next = (i + 1) % ROUND ? i + 1 : i + 1 - ROUND; faces.push(i, next, i + ROUND, next, next + ROUND, i + ROUND); }
    for (const last of [0, 1]) { const from = count + last * face, add = (a, b, c) => (last ? faces.push(a, b, c) : faces.push(a, c, b)); for (let r = 0; r < RINGS.length; r++) for (let k = 0; k < ROUND; k++) { const a = from + r * ROUND + k, b = from + r * ROUND + (k + 1) % ROUND; if (r === RINGS.length - 1) add(a, b, from + face - 1); else { add(a, b, a + ROUND); add(b, b + ROUND, a + ROUND); } } }
    for (let i = 0; i < count; i++) { const { grain, phase } = fibres[i % ROUND], x = rows[Math.floor(i / ROUND)], tone = 0.6 + 0.4 * grain + 0.07 * Math.sin(x / 23 + phase) + 0.035 * Math.sin(x / 43); color.set([0.65 * tone, 0.46 * tone, 0.22 * tone], 3 * i); }
    for (const last of [0, 1]) for (let i = 0; i < face; i++) { const rough = half && (last ? rows.at(-1) : rows[0]) === 0, pick = rough ? chance(i, 11) : 0.55, brown = rough && chance(i, 13) > 0.72; color.set(brown ? [0.2, 0.105, 0.04] : [mix(0.3, 0.6, pick), mix(0.17, 0.42, pick), mix(0.06, 0.2, pick)], 3 * (count + last * face + i)); }
    geometry.setIndex(faces); geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(3 * vertices), 3).setUsage(T.DynamicDrawUsage)); geometry.setAttribute('normal', new T.BufferAttribute(new Float32Array(3 * vertices), 3).setUsage(T.DynamicDrawUsage)); geometry.setAttribute('color', new T.BufferAttribute(color, 3));
    const mesh = new T.Mesh(geometry, wood); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh); parts.push({ half, rows, count, face, geometry, mesh });
  }
  // the torn fibres that stand out of each half, and a few long slivers that peel off below
  const SLIVERS = [[-1, 0.95, 0.35, 10, 9, 0.42], [-1, 0.93, -0.5, 8, 6, 0.32], [1, 0.95, -0.2, 9, 8, 0.38], [1, 0.92, 0.62, 7, 5, 0.3], [-1, 0.96, -0.1, 14, 15, 0.36], [1, 0.97, 0.3, 15, 13, 0.34], [-1, 0.9, 0.7, 9, 11, 0.24], [1, 0.9, -0.6, 10, 10, 0.24]], bits = [], ALONG = [0, 0.45, 0.8, 1], TAPER = [1, 0.85, 0.5, 0.04];
  for (const half of [-1, 1]) { for (let i = 0; i < 60; i++) { const k = i + (half < 0 ? 0 : 200), r = 0.94 * Math.sqrt(chance(k, 21)), a = 2 * Math.PI * chance(k, 22), low = (1 - r * Math.cos(a)) / 2; if (low < 0.22) continue; bits.push({ half, up: r * Math.cos(a) * ROD.radius, side: r * Math.sin(a) * ROD.radius, root: 2.8, far: (0.6 + 6.5 * chance(k, 23) ** 1.8) * (0.35 + 0.65 * low), wide: mix(0.1, 0.3, chance(k, 24)), thin: mix(0.07, 0.16, chance(k, 25)), tip: (chance(k, 26) - 0.5) * 0.34, yaw: (chance(k, 27) - 0.5) * 0.3, tone: chance(k, 28) }); } SLIVERS.forEach(([mine, low, side, root, far, wide], i) => { if (mine === half) bits.push({ half, up: -low * ROD.radius * Math.sqrt(1 - side * side * 0.98), side: side * low * ROD.radius, root, far, wide, thin: 0.11, tip: -0.14 - 0.05 * i, yaw: 0.05 * (i % 2 ? 1 : -1), tone: 0.8 }); }); }
  const each = ALONG.length * 4, splinters = own(new T.BufferGeometry()), place = new Float32Array(3 * bits.length * each); splinters.setIndex(bits.flatMap((unused, n) => ALONG.slice(1).flatMap((u, i) => [0, 1, 2, 3].flatMap((k) => { const a = n * each + 4 * i + k, b = n * each + 4 * i + (k + 1) % 4; return [a, b, a + 4, b, b + 4, a + 4]; }))));
  splinters.setAttribute('position', new T.BufferAttribute(place, 3).setUsage(T.DynamicDrawUsage)); splinters.setAttribute('normal', new T.BufferAttribute(new Float32Array(place.length), 3)); splinters.setAttribute('color', new T.BufferAttribute(Float32Array.from(bits.flatMap(({ tone }) => ALONG.flatMap((u) => Array(4).fill([mix(0.36, 0.72, tone * 0.7 + 0.3 * u), mix(0.21, 0.52, tone * 0.7 + 0.3 * u), mix(0.07, 0.26, tone * 0.7 + 0.3 * u)]).flat()))), 3));
  const fringe = new T.Mesh(splinters, torn); fringe.castShadow = true; fringe.frustumCulled = false; group.add(fringe);
  // chips that fly at every crack
  const chips = new T.InstancedMesh(own(new T.BoxGeometry(1, 1, 1)), own(torn.clone()) /* (one for many and one for the fringe: else three.js looks for the program anew at every change) */, 36), M = new T.Matrix4(), E = new T.Euler(), R = new T.Quaternion(), A = new T.Vector3(), B = new T.Vector3(); chips.geometry.setAttribute('color', new T.BufferAttribute(new Float32Array(72).map((unused, i) => [0.6, 0.42, 0.2][i % 3]), 3)); chips.frustumCulled = false; chips.castShadow = true; chips.count = 0; group.add(chips);
  let last = ''; const P = [0, 0, 0], Q = [0, 0, 0];
  return { group,
    // shape: { bow, fold, crack }, more: { cracks: [{ age, at }] }
    show(shape, { cracks = [], still = false } = {}) {
      const id = `${shape.bow.toFixed(3)}|${shape.fold.toFixed(4)}|${shape.crack.toFixed(3)}`, open = shape.crack > 0;
      for (const { half, rows, count, face, geometry, mesh } of parts) {
        mesh.visible = open === Boolean(half); if (!mesh.visible || id === last) continue; const out = geometry.attributes.position.array, profile = rodProfile(shape); let o = 0; const put = (x, up, z) => { profile(x, up, z, half, P); out[o++] = P[0]; out[o++] = P[1] + ROD.y; out[o++] = P[2]; };
        for (const x of rows) for (const { up, side, split } of fibres) put(x + half * brokenAt(shape.crack, up) * split * 1.9 * Math.max(0, 1 - Math.abs(x) / 7), up, side);
        for (const end of [0, 1]) { const from = end ? count - ROUND : 0, x = end ? rows.at(-1) : rows[0]; out.copyWithin(o, from * 3, (from + ROUND) * 3); o += ROUND * 3; const deep = (up, seed) => (x === 0 ? half * brokenAt(shape.crack, up) * chance(seed, 17) * 2.3 : 0); for (let r = 1; r < RINGS.length; r++) fibres.forEach(({ up, side }, k) => put(x + deep(up * RINGS[r], r * ROUND + k), up * RINGS[r], side * RINGS[r])); put(x + deep(0, 5), 0, 0); }
        geometry.attributes.position.needsUpdate = true; geometry.computeVertexNormals();
      }
      fringe.visible = open; if (open && id !== last) {
        const profile = rodProfile(shape); let o = 0; for (const { half, up, side, root, far, wide, thin, tip, yaw } of bits) {
          profile(half * root, up, side, half, P); profile(half * (root + 2.5), up, side, half, Q); const l = Math.hypot(P[0] - Q[0], P[1] - Q[1]) || 1, d = [(P[0] - Q[0]) / l, (P[1] - Q[1]) / l], loose = brokenAt(shape.crack, up), long = root - 0.4 + (far + 0.4) * loose;
          ALONG.forEach((u, i) => { const run = long * u, lift = tip * loose * run * u * Math.sign(d[0] || 1) * -half, over = yaw * loose * run * u, w = wide * TAPER[i], h = thin * TAPER[i], x = P[0] + d[0] * run - d[1] * lift, y = P[1] + d[1] * run + d[0] * lift; for (const [a, b] of [[-w, -h], [w, -h], [w, h], [-w, h]]) { place[o++] = x - d[1] * b * -half; place[o++] = y + Math.abs(d[0]) * b + ROD.y; place[o++] = P[2] + over + a; } });
        } splinters.attributes.position.needsUpdate = true; splinters.computeVertexNormals();
      }
      last = id; let n = 0; if (!still) cracks.forEach(({ age }, i) => { if (age < 0 || age > 0.7) return; for (let k = 0; k < (i % 3 === 2 ? 6 : 4) && n < 36; k++) { const seed = 31 * i + k, vx = (chance(seed, 41) - 0.5) * 130, vy = 30 + 70 * chance(seed, 42), vz = 40 + 90 * chance(seed, 43), size = mix(0.7, 2.6, chance(seed, 44)); A.set(vx * age, ROD.y - 4 + vy * age - 900 * age * age, ROD.radius + vz * age); E.set(9 * age * chance(seed, 45), 14 * age, 11 * age * chance(seed, 46)); chips.setMatrixAt(n++, M.compose(A, R.setFromEuler(E), B.set(size, 0.28, 0.4))); } });
      chips.count = n; chips.visible = n > 0; if (n) chips.instanceMatrix.needsUpdate = true;
    } };
}
