// Pool Sniper: the hall round the table. Two pictures rendered from the arcade's own hall (tools/studio-play-20270119/pool-hall.md): one in all directions from 1.45 m over the floor in the
// middle of the table, one of the floor from above. The first is made a little soft, like the background of a photograph; it is what the walls show, what the floor, the balls and the metal
// mirror, and what lights the table. The floor is the second one with that mirror over it. If the pictures do not come, a plain grey hall stands there and the game goes on.
// Metres; three.js axes; the middle of the table's bed is the origin (the hall's plan: x + 4, y - 16.95).
import * as THREE from 'three';

const HOME = new URL('../../assets/play/20270204/pool/', import.meta.url).href;
export const GROUND = -0.8;
const TAU = Math.PI * 2, HIGH = 4.5, EYE = [0, GROUND + 1.45, 0], BOX = { x0: -4.5, x1: 6.6, z0: -5.15, z1: 7.2 }; // BOX: the walls the picture is thrown on (the lounge's own two, and two in front of the next machines); the picture of the floor is as large
export const HALL_TONES = Object.freeze({ dark: '#1d2327', mural: '#5cb41a', amber: '#e3ad4b', red: '#cf1d18', line: '#9fe0ff' });
const T = HALL_TONES, tone = (hex, much = 1) => new THREE.Color(hex).multiplyScalar(much), vec = (hex, much = 1) => `vec3(${tone(hex, much).toArray().map((v) => v.toFixed(4)).join(', ')})`, f = (v) => v.toFixed(4);

/* ---------- the pictures ---------- */
export async function loadHall({ own, small }) {
  const one = async (name, plain) => {
    let image; try { const answer = await fetch(HOME + name); if (!answer.ok) throw new Error(`${answer.status}`); image = await createImageBitmap(await answer.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { image = document.createElement('canvas'); image.width = 256; image.height = 128; const g = image.getContext('2d'); plain(g); }
    const t = own(new THREE.Texture(image)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; own({ dispose() { image.close?.(); } }); return t;
  };
  const [round, floor] = await Promise.all([
    one(small ? 'hall-2048.webp' : 'hall-4096.webp', (g) => { const l = g.createLinearGradient(0, 0, 0, 128); for (const [at, c] of [[0, '#6d767c'], [0.4, '#59636a'], [0.48, '#23292d'], [0.52, '#6b757c'], [0.72, '#5a656c'], [0.8, '#1f262a'], [1, '#14191c']]) l.addColorStop(at, c); g.fillStyle = l; g.fillRect(0, 0, 256, 128); }),
    one('floor.webp', (g) => { g.fillStyle = '#69747a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#2e7a48'; g.beginPath(); g.roundRect(24, 48, 56, 46, 10); g.fill(); g.fillStyle = '#000'; g.fillRect(128, 0, 128, 128); }),
  ]);
  round.wrapS = THREE.RepeatWrapping; round.generateMipmaps = true; round.minFilter = THREE.LinearMipmapLinearFilter; floor.generateMipmaps = false; floor.minFilter = THREE.LinearFilter; return { round, floor };
}

/* ---------- the hall ---------- */
// The box over the table is the only lamp that counts here: the hall round it is a stop darker than by day, its lights keep theirs.
const DIM = (c) => `(${c} * (0.5 + 0.45 * smoothstep(0.35, 1.0, dot(${c}, vec3(0.2126, 0.7152, 0.0722)))))`;
// pictures: from loadHall. body: the table's outline on the floor, {hx, hy, low, high}: it is mirrored in the floor too.
export function makeHall({ pictures, scene, renderer, own, lowTier, small, body, lamp }) {
  const side = lowTier || small ? 640 : 1024, soft = own(new THREE.WebGLCubeRenderTarget(side, { type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }));
  const kept = { target: renderer.getRenderTarget(), auto: renderer.autoClear }; renderer.autoClear = true;
  // out of focus: each direction is the middle of a small disc of directions, and what is bright counts for more, as it does in a lens
  const ways = new THREE.SphereGeometry(5, 48, 32), blur = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uRound: { value: pictures.round } }, vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vD; uniform sampler2D uRound; void main() { vec3 d = normalize(vD), a = normalize(cross(d, abs(d.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), b = cross(d, a), sum = vec3(0.0); float all = 0.0; for (int i = 0; i < 40; i++) { float r = sqrt((float(i) + 0.5) / 40.0) * 0.0075, t = float(i) * 2.39996; vec3 e = normalize(d + (a * cos(t) + b * sin(t)) * r), c = textureLod(uRound, vec2(0.5 + atan(e.x, -e.z) * 0.15915494, 0.5 + asin(clamp(e.y, -1.0, 1.0)) * 0.31830989), ${small ? '0.0' : '0.6'}).rgb; float w = 1.0 + 2.5 * pow(max(c.r, max(c.g, c.b)), 3.0); sum += c * w; all += w; } gl_FragColor = vec4(sum / all, 1.0); }` }), dome = new THREE.Mesh(ways, blur), second = new THREE.Scene(); second.add(dome);
  { const camera = new THREE.CubeCamera(0.05, 40, soft); second.add(camera); camera.update(renderer, second); }
  // the same with less colour, its lights brighter than a picture can hold, and the lit lamp over the table: what the metal, the plastic and the varnish mirror
  const calm = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { uHall: { value: soft.texture } }, vertexShader: blur.vertexShader, fragmentShader: 'varying vec3 vD; uniform samplerCube uHall; void main() { vec3 c = textureLod(uHall, normalize(vD), 1.0).rgb; float l = dot(c, vec3(0.3, 0.6, 0.1)); gl_FragColor = vec4(mix(vec3(l), c, 0.35) * (1.2 + 4.0 * pow(l, 4.0)), 1.0); }' }), third = new THREE.Scene(), lit = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.62).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: tone(lamp, 19), side: THREE.DoubleSide })); lit.position.y = 2.4; third.add(new THREE.Mesh(ways, calm), lit);
  const tube = new THREE.PlaneGeometry(0.3, 2.6), bright = new THREE.MeshBasicMaterial({ color: tone('#eef3f6', 3.4), side: THREE.DoubleSide }); for (let i = 0; i < 7; i++) { const a = 0.35 + i * TAU / 7, m = new THREE.Mesh(tube, bright); m.position.set(4 * Math.cos(a), 1.1, 4 * Math.sin(a)); m.rotation.y = Math.PI / 2 - a; third.add(m); } // (the tall lights on the hall's walls, as the launcher's plates see them: whichever way it is turned, one of them runs along an edge)
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(5, 3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: tone('#8fb2e6', 1.1) })); cloth.position.y = -0.7; third.add(cloth); // (and the lit table under it)
  const maker = new THREE.PMREMGenerator(renderer), made = own(maker.fromScene(third, 0.012)); maker.dispose(); renderer.setRenderTarget(kept.target); renderer.autoClear = kept.auto;
  for (const x of [ways, blur, calm, lit.geometry, lit.material, tube, bright, cloth.geometry, cloth.material, pictures.round]) x.dispose();
  scene.background = null; scene.environment = made.texture; scene.environmentIntensity = 0.45;

  /* what one sees of it: the walls and the ceiling, with the picture thrown on them from where it was taken, so that they move past each other as walls do */
  const w = BOX.x1 - BOX.x0, d = BOX.z1 - BOX.z0, uHall = { value: soft.texture }, wall = new THREE.BoxGeometry(w, HIGH, d); wall.translate((BOX.x0 + BOX.x1) / 2, GROUND + HIGH / 2, (BOX.z0 + BOX.z1) / 2); wall.setIndex([...wall.index.array].filter((unused, i) => Math.floor(i / 6) !== 3)); // (without the floor)
  const far = new THREE.Mesh(own(wall), own(new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { uHall }, vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `varying vec3 vP; uniform samplerCube uHall; void main() { gl_FragColor = vec4(${DIM('textureLod(uHall, vP - vec3(' + EYE.map(f).join(', ') + '), 0.0).rgb')}, 1.0);\n#include <colorspace_fragment>\n}` }))); far.renderOrder = -1; far.name = 'hall'; scene.add(far);

  /* the floor: the picture of it, and over that what it mirrors: the walls, the lights, the table; round the feet of the machines and along the walls the picture from the table */
  const floor = new THREE.Mesh(own(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), own(new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uHall, uFloor: { value: pictures.floor } }, vertexShader: 'varying vec3 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }', fragmentShader: `varying vec3 vP; uniform samplerCube uHall; uniform sampler2D uFloor;
    const vec3 EYE = vec3(${EYE.map(f).join(', ')}), LO = vec3(${f(BOX.x0)}, ${f(GROUND)}, ${f(BOX.z0)}), HI = vec3(${f(BOX.x1)}, ${f(GROUND + HIGH)}, ${f(BOX.z1)}), LINE = ${vec(T.line, 1.15)}; const vec2 BODY = vec2(${f(body.hx)}, ${f(body.hy)});
    // the table as the floor sees it: its white sides with the line of light at their lower edge, the dark underneath, the legs. rgb, and how much of it is there
    vec4 tableSeen(vec3 p, vec3 r) {
      vec4 seen = vec4(0.0); vec2 s = vec2(abs(r.x) < 1e-4 ? 1e-4 : r.x, abs(r.z) < 1e-4 ? 1e-4 : r.z), a = (-BODY - p.xz) / s, b = (BODY - p.xz) / s, lo = min(a, b), hi = max(a, b); float into = max(max(lo.x, lo.y), 0.0), out_ = min(hi.x, hi.y), w = 0.006 + 0.035 * into;
      float gap = 0.012 + 0.05 * into; if (out_ > into) { float h = p.y + r.y * into, up = ${f(body.low)}, end = p.y + r.y * out_, side = smoothstep(up - w, up + w, h) * (1.0 - smoothstep(${f(body.high)} - w, ${f(body.high)} + w, h)), under = (1.0 - smoothstep(up - w, up + w, h)) * smoothstep(up - w, up + w, end), in_ = smoothstep(0.0, gap, out_ - into);
        seen = vec4(mix(vec3(0.03, 0.035, 0.04), mix(vec3(0.62, 0.66, 0.68), vec3(0.022), smoothstep(${f(body.rail)} - w, ${f(body.rail)} + w, h)), side), max(side, under) * in_); seen.rgb += LINE * exp(-abs(h - up) / (0.012 + w)) * step(1e-4, into) * in_; }
      for (int i = 0; i < 4; i++) { vec2 leg = vec2(i < 2 ? -1.0 : 1.0, i == 0 || i == 2 ? -1.0 : 1.0) * vec2(${f(body.legs[0])}, ${f(body.legs[1])}) - p.xz; float l = length(r.xz), t = dot(leg, r.xz) / max(l * l, 1e-4), off = abs(leg.x * r.z - leg.y * r.x) / max(l, 1e-3), h = p.y + r.y * t, much = step(0.0, t) * (1.0 - smoothstep(0.045, 0.06 + 0.05 * t, off)) * (1.0 - smoothstep(${f(body.low)} - 0.02, ${f(body.low)} + 0.02, h)); seen = mix(seen, vec4(vec3(0.42, 0.45, 0.47), 1.0), much * 0.85); }
      return seen;
    }
    void main() {
      vec3 e = normalize(vP - cameraPosition), r = reflect(e, vec3(0.0, 1.0, 0.0)), safe = mix(r, vec3(1e-4), lessThan(abs(r), vec3(1e-4))), t3 = max((LO - vP) / safe, (HI - vP) / safe); float t = min(t3.x, min(t3.y, t3.z)), flat_ = 1.0 - clamp(-e.y, 0.0, 1.0);
      vec2 in_ = abs(vP.xz) - BODY; float far = length(max(in_, 0.0)) + min(max(in_.x, in_.y), 0.0);
      // what a ground floor mirrors: soft, and softer upwards and downwards than sideways
      vec3 mirror = vec3(0.0); float soft_ = clamp(1.1 + 0.3 * t, 0.0, 3.4); for (int i = -2; i <= 2; i++) { vec3 d = normalize(r + vec3(0.0, float(i) * 0.034, 0.0)); d.y = max(d.y, 0.004); mirror += textureLod(uHall, vP + d * t - EYE, soft_).rgb * (i == 0 ? 0.28 : abs(i) == 1 ? 0.22 : 0.14); } vec4 table = tableSeen(vP, r); mirror = mix(mirror, table.rgb, table.a);
      vec2 at = clamp(vec2((vP.x - LO.x) / (HI.x - LO.x), (HI.z - vP.z) / (HI.z - LO.z)), 0.004, 0.996); vec3 c = texture2D(uFloor, vec2(at.x * 0.5, at.y)).rgb; float round_ = texture2D(uFloor, vec2(0.5 + at.x * 0.5, at.y)).g;
      vec2 leg = abs(vP.xz) - vec2(${f(body.legs[0])}, ${f(body.legs[1])}); c *= 1.0 - 0.75 * exp(-dot(leg, leg) / 0.006); // (where the table stands)
      c = c * (0.86 - 0.22 * flat_) + LINE * 0.08 * exp(-abs(far) / 0.22) * vec3(0.7, 0.9, 1.0) + mirror * (0.05 + 0.4 * pow(flat_, 3.2));
      c = mix(c, textureLod(uHall, vP - EYE, 0.0).rgb, round_);
      float near_ = exp(-max(far, 0.0) / 0.9); // (the table's own shade: under it and round it the lamp of the box does not reach)
      gl_FragColor = vec4(${DIM('c')} * mix(0.62, 0.34, near_), 1.0);\n#include <colorspace_fragment>\n}` }))); floor.position.set((BOX.x0 + BOX.x1) / 2, GROUND, (BOX.z0 + BOX.z1) / 2); floor.name = 'floor'; scene.add(floor);
  return { picture: soft.texture, far, floor };
}
