// The hall of POINT CLOUD NINE as the scanner's eye has it: a lit picture and a depth for every direction (made from the hall's model by
// tools/studio-play-20270119/scan-pack.py), with the things and mirrors of a round laid into both. The picture is drawn on a shell round the eye; a point stands where its ray meets the hall, so that both lie
// exactly over each other as long as one looks from the eye. The world here: the eye over the origin, y up, the hall towards -z, metres.
// Every point of the cloud is there from the beginning, evenly spread over all directions; it shows once enough light has fallen into its direction (scan-core.js,
// lightOf). So nothing piles up, a swept place looks the same whoever swept it, and the graphics card gets one small picture of the light a frame and no points.
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { CELL, GLASS, HALL, ROBOT, ROVER, THINGS, lightOf, reachOf, seenFrom } from './scan-core.js';

const D = Math.PI / 180, [L, R] = HALL.yaw, [LOW, HIGH] = HALL.pitch, WIDE = R - L, TALL = HIGH - LOW, [W, H] = HALL.size, LOG = Math.log(HALL.far / HALL.near);
export const EYE = new THREE.Vector3(0, HALL.eye[2], 0);
export const direction = (yaw, pitch, to = new THREE.Vector3()) => to.set(Math.sin(yaw * D) * Math.cos(pitch * D), Math.sin(pitch * D), -Math.cos(yaw * D) * Math.cos(pitch * D));
export const angles = (v) => [Math.atan2(v.x, -v.z) / D, Math.atan2(v.y, Math.hypot(v.x, v.z)) / D];
const at = (name) => new URL(`../../${name}`, import.meta.url).href, SIDE = 96, PICTURE = 160, DEEP = 0.8; // (the pictures of the things: points and picture points across, metres before and behind the middle)

// near to far: red, orange, yellow, green, cyan, blue. Scientific colour, for the points only; it stops well before purple.
const SCALE = [[0, 0xff3a24], [0.17, 0xff8a1c], [0.33, 0xffdf3d], [0.52, 0x46e06a], [0.74, 0x25d0f2], [1, 0x32a2ff]].map(([u, c]) => [u, new THREE.Color(c)]);
export const NEAREST = 3.4, FARTHEST = 21; // metres over which the colours run
const GLSL = `
  const float LOG = ${LOG.toFixed(8)}, D = ${D.toFixed(10)}; const vec2 GRID = vec2(${W}.0, ${H}.0);
  float deep(sampler2D depth, vec2 u) { vec2 c = texture2D(depth, u).rg; return (c.r * 255.0 + c.g * 65280.0) / 4095.0 * LOG; } // (12 bits in two bytes; the logarithm of the distance)
  float metres(sampler2D depth, vec2 u) { return exp(deep(depth, u)) * ${HALL.near.toFixed(3)}; }
  vec3 scaled(float d) { float u = clamp(log(d / ${NEAREST.toFixed(2)}) / ${Math.log(FARTHEST / NEAREST).toFixed(6)}, 0.0, 1.0); vec3 c = vec3(${SCALE[0][1].toArray().map((v) => v.toFixed(4))});
    ${SCALE.slice(1).map(([u, c], i) => `c = mix(c, vec3(${c.toArray().map((v) => v.toFixed(4))}), smoothstep(${SCALE[i][0].toFixed(3)}, ${u.toFixed(3)}, u));`).join(' ')} return c; }`;

export async function loadHall(ctx) {
  const { signal, own, lowTier } = ctx, picture = async (name) => createImageBitmap(await (await fetch(at(name), { signal })).blob());
  const [raw, lit, kit, sheet9] = await Promise.all([fetchProjectBuffer(at(HALL.files.depth), { signal }), picture(HALL.files.hall), fetchProjectBuffer(at(HALL.files.shapes), { signal }), picture(HALL.files.things)]), view8 = (b) => new Uint8Array(b.buffer ? b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) : b), bytes = view8(raw), shapes = view8(kit), robot = new Int8Array(shapes.buffer, 27 * SIDE * SIDE, 7 * ROBOT.count);
  // the depths of the hall: 12 bits each, kept as what differs from the three neighbours' guess (scan-pack.py)
  const total = W * H, codes = new Uint16Array(total);
  for (let y = 0, i = 0; y < H; y += 1) { for (let x = 0; x < W; x += 1, i += 1) {
    const a = x ? codes[i - 1] : 0, b = y ? codes[i - W] : 0, c = x && y ? codes[i - W - 1] : 0, top = a > b ? a : b, bottom = a > b ? b : a, guess = c >= top ? bottom : c <= bottom ? top : a + b - c, more = bytes[total + (i >> 1)];
    codes[i] = (guess + bytes[i] + ((i & 1 ? more >> 4 : more & 15) << 8)) & 4095;
  } if (y === H >> 1) await new Promise((done) => setTimeout(done)); } // (the page may breathe)
  const now = codes.slice(), depth = own(new THREE.DataTexture(new Uint8Array(now.buffer), W, H, THREE.RGFormat, THREE.UnsignedByteType)); depth.minFilter = depth.magFilter = THREE.NearestFilter; depth.generateMipmaps = false;
  // the picture of this round: the empty hall with the nine things laid into it
  const canvas = document.createElement('canvas'), shrink = lowTier ? 0.7 : 1; canvas.width = Math.round(lit.width * shrink); canvas.height = Math.round(lit.height * shrink); const pen = canvas.getContext('2d', { alpha: false }), map = own(new THREE.CanvasTexture(canvas)); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.minFilter = THREE.LinearMipmapLinearFilter; map.generateMipmaps = true;
  const px = canvas.width / WIDE; pen.imageSmoothingQuality = 'high';
  const uniforms = { uDepth: { value: depth }, uMap: { value: map }, uLit: { value: 99 }, uBand: { value: 0.9 }, uEdge: { value: 0 }, uTime: { value: 0 }, uShare: { value: 1 }, uAll: { value: 0 }, uTrue: { value: 0 }, uCut: { value: 99 }, uSize: { value: 2.4 }, uFade: { value: 1 }, uEye: { value: EYE }, uShake: { value: 0 }, uTrace: { value: 0 } };

  // the things and mirrors of a round (scan-core.js) laid into the hall's depth and into its picture
  const codeOf = (metres) => Math.max(0, Math.min(4095, Math.round(4095 * Math.log(metres / HALL.near) / LOG)));
  const over = (box, each) => { const x0 = Math.max(0, Math.floor((box[0] - L) * HALL.deep)), x1 = Math.min(W - 1, Math.ceil((box[2] - L) * HALL.deep)), y0 = Math.max(0, Math.floor((HIGH - box[3]) * HALL.deep)), y1 = Math.min(H - 1, Math.ceil((HIGH - box[1]) * HALL.deep)); for (let y = y0; y <= y1; y += 1) for (let x = x0; x <= x1; x += 1) each(L + (x + 0.5) / HALL.deep, HIGH - (y + 0.5) / HALL.deep, y * W + x); };
  const behind = (thing, yaw, pitch) => { let u = (yaw - thing.yaw) / thing.wide + 0.5; const v = 0.5 - (pitch - thing.pitch) / thing.high; if (u < 0 || u >= 1 || v < 0 || v >= 1) return NaN; if (thing.flip) u = 1 - u; const b = shapes[(3 * thing.kind + thing.view) * SIDE * SIDE + Math.min(SIDE - 1, Math.floor(v * SIDE)) * SIDE + Math.min(SIDE - 1, Math.floor(u * SIDE))]; return b ? thing.d + (b - 128) / 127 * DEEP * thing.size * (thing.flip ? 0.6 : 1) : NaN; };
  function glass(m) { // what a scanner gets out of a mirror: its frame where it stands, and inside it the room behind the glass, as far away as the light had to go
    const tx = -m.nz, tz = m.nx, c = m.x * m.nx + m.z * m.nz, wall = [[-8.5, 8.5], [0, 4.5], [-21.4, 0.7]];
    over(m.box, (yaw, pitch, i) => { direction(yaw, pitch, way); const flat = way.x * m.nx + way.z * m.nz; if (flat > -0.02) return; const t = c / flat, x = way.x * t, y = EYE.y + way.y * t, z = way.z * t, along = Math.abs((x - m.x) * tx + (z - m.z) * tz); if (along > GLASS.wide / 2 || y < GLASS.low || y > GLASS.high || codeOf(t) > now[i]) return;
      if (along > GLASS.wide / 2 - GLASS.frame || y < GLASS.low + GLASS.frame || y > GLASS.high - GLASS.frame) { now[i] = codeOf(t); return; } let far = 99; [[x, way.x - 2 * flat * m.nx], [y, way.y], [z, way.z - 2 * flat * m.nz]].forEach(([from, go], a) => { if (Math.abs(go) > 1e-5) far = Math.min(far, (wall[a][go > 0 ? 1 : 0] - from) / go); }); now[i] = codeOf(Math.min(HALL.far - 0.1, t + Math.max(0.05, far))); });
    const edge = []; for (const [low, a, b] of [[GLASS.low, -1, 1], [GLASS.high, 1, -1]]) for (let k = 0; k <= 8; k += 1) { const u = (a + (b - a) * k / 8) * GLASS.wide / 2, [yaw, pitch] = seenFrom(m.x + tx * u, low, m.z + tz * u); edge.push([(yaw - L) * px, (HIGH - pitch) * px]); }
    const shape = new Path2D(); edge.forEach(([x, y], k) => (k ? shape.lineTo(x, y) : shape.moveTo(x, y))); shape.closePath(); return shape;
  }
  const way = new THREE.Vector3(), paste = (t) => { const w = t.wide * px, h = t.high * px; pen.save(); pen.translate((t.yaw - L) * px, (HIGH - t.pitch) * px); if (t.flip) pen.scale(-1, 1); pen.drawImage(sheet9, PICTURE * t.kind, PICTURE * t.view, PICTURE, PICTURE, -w / 2, -h / 2, w, h); pen.restore(); };
  function lay(things = [], mirrors = []) {
    now.set(codes); pen.drawImage(lit, 0, 0, canvas.width, canvas.height);
    const shapesOf = mirrors.map((m) => { const shape = glass(m); pen.fillStyle = '#5d7486'; pen.fill(shape); pen.strokeStyle = '#eef2f4'; pen.lineWidth = Math.max(2, px * 0.4); pen.stroke(shape); return shape; });
    for (const t of things) { if (t.rider !== undefined) continue; over([t.yaw - t.wide / 2, t.pitch - t.high / 2, t.yaw + t.wide / 2, t.pitch + t.high / 2], (yaw, pitch, i) => { const far = behind(t, yaw, pitch); if (far === far) { const c = codeOf(far); if (c < now[i]) now[i] = c; } }); // (a reflection lies before the room behind the glass and behind the frame)
      if (t.ghost === undefined) paste(t); else { pen.save(); pen.clip(shapesOf[t.ghost]); pen.globalAlpha = 0.8; paste(t); pen.restore(); } }
    depth.needsUpdate = map.needsUpdate = true; develop();
  }
  const distance = (yaw, pitch) => { const x = Math.min(W - 1, Math.max(0, Math.floor((yaw - L) * HALL.deep))), y = Math.min(H - 1, Math.max(0, Math.floor((HIGH - pitch) * HALL.deep))); return HALL.near * Math.exp(now[y * W + x] / 4095 * LOG); };
  const point = (yaw, pitch, to = new THREE.Vector3()) => { const d = distance(yaw, pitch); return direction(yaw, pitch, to).multiplyScalar(d).add(EYE); };

  // ---- the lit hall ----
  const shell = new THREE.BufferGeometry(), nx = 112, ny = 84, place = [], uv = [], index = [], v = new THREE.Vector3();
  for (let j = 0; j <= ny; j += 1) for (let i = 0; i <= nx; i += 1) { direction(L + WIDE * i / nx, LOW + TALL * j / ny, v).multiplyScalar(60); place.push(v.x, v.y, v.z); uv.push(i / nx, j / ny); }
  for (let j = 0; j < ny; j += 1) for (let i = 0; i < nx; i += 1) { const a = j * (nx + 1) + i; index.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); }
  shell.setAttribute('position', new THREE.Float32BufferAttribute(place, 3)); shell.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); shell.setIndex(index);
  const paint = new THREE.ShaderMaterial({ uniforms, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D uDepth, uMap; uniform float uLit, uBand, uEdge, uFade; varying vec2 vUv; ${GLSL}
      void main() { float d = metres(uDepth, vec2(vUv.x, 1.0 - vUv.y)), on = 1.0 - smoothstep(uLit - uBand, uLit, d), front = uEdge * exp(-pow((d - uLit + 0.35 * uBand) / (0.32 * uBand), 2.0));
        vec3 c = texture2D(uMap, vUv).rgb; c = c * on * uFade + front * (0.35 * scaled(d) + 0.9 * c); gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }` });
  const room = new THREE.Mesh(shell, paint); room.position.copy(EYE); room.frustumCulled = false; room.renderOrder = -10; own(paint);

  // ---- how the points of this round look: worked out once for every direction, then only read ----
  // The colour of the distance; how light the surface is in the picture; a light from the upper left, so that floor, fronts and sides differ; what stands before something else gets a dark seam round
  // it and a light edge. Kept as a square root, for the dark tones. And how many of its points a place shows: fewer on the floor and in a seam, so that whatever stands on the floor stands out.
  const shade = own(new THREE.WebGLRenderTarget(W, H, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false })), sheet = own(new THREE.PlaneGeometry(2, 2)), still = new THREE.Camera(), press = new THREE.Scene();
  const inks = own(new THREE.ShaderMaterial({ uniforms: { uDepth: uniforms.uDepth, uMap: uniforms.uMap }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uDepth, uMap; varying vec2 vUv; ${GLSL}
      float at(vec2 px) { return deep(uDepth, vec2(vUv.x, 1.0 - vUv.y) + vec2(px.x, -px.y) / GRID); }
      float slope(vec2 way, float here) { float a = here - at(-4.0 * way), b = at(4.0 * way) - here, c = here - at(-7.0 * way), d = at(7.0 * way) - here; return (abs(a) < abs(b) ? a / 4.0 + c / 7.0 : b / 4.0 + d / 7.0) * 0.5; }
      void main() { float here = at(vec2(0.0)), far = exp(here) * ${HALL.near.toFixed(3)}, yaw = (${L.toFixed(1)} + ${WIDE.toFixed(1)} * vUv.x) * D, pitch = (${LOW.toFixed(1)} + ${TALL.toFixed(1)} * vUv.y) * D, one = D / ${HALL.deep.toFixed(1)};
        vec3 look = vec3(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)), right = vec3(cos(yaw), 0.0, sin(yaw)), up = cross(right, look); vec2 g = clamp(vec2(slope(vec2(1.0, 0.0), here) / (one * cos(pitch)), slope(vec2(0.0, 1.0), here) / one), -9.0, 9.0);
        vec3 n = normalize(g.x * right + g.y * up - look); float sun = max(0.0, dot(n, normalize(vec3(-0.42, 0.62, 0.66)))), side = max(0.0, dot(n, normalize(vec3(0.8, 0.1, 0.5)))), ground = step(${EYE.y.toFixed(3)} + far * look.y, 0.06);
        float back = 0.0, front = 0.0, round = 0.0; for (int i = 0; i < 4; i += 1) { float a = 0.7854 * float(i); vec2 w = vec2(cos(a), sin(a)); float near = 0.5 * (at(3.4 * w) + at(-3.4 * w)) - here, wide = 0.5 * (at(11.0 * w) + at(-11.0 * w)) - here; back = max(back, clamp(-near, 0.0, 0.03)); front = max(front, clamp(near, 0.0, 0.03)); round += clamp(-wide, 0.0, 0.06); } /* (a slope is none: both sides cancel) */
        vec3 own = textureLod(uMap, vUv, 1.0).rgb; float light = mix(pow(dot(own, vec3(0.25, 0.6, 0.15)), 0.8), 0.36, 0.8 * ground); // (the floor mirrors the lamps; a beam sees none of that)
        float warm = 1.0 - smoothstep(5.0, 9.0, far); /* (dark orange is brown: what is near stays bright) */ vec3 c = scaled(far) * mix(0.36 + 1.95 * light, 0.86 + 0.75 * light, warm) * mix(0.5 + 0.8 * sun + 0.28 * side, 0.72 + 0.6 * sun + 0.2 * side, warm) * exp(-45.0 * back) * (1.0 - 0.7 * clamp(round / 0.12, 0.0, 1.0)); c += smoothstep(0.004, 0.022, front) * (0.75 * scaled(far) + 0.2); float seam = max(1.0 - exp(-45.0 * back), 0.8 * clamp(round / 0.12, 0.0, 1.0)); gl_FragColor = vec4(sqrt(clamp(c / 1.6, 0.0, 1.0)), (1.0 - 0.52 * ground) * (1.0 - 0.8 * seam)); }` })), plate = new THREE.Mesh(sheet, inks); plate.frustumCulled = false; press.add(plate);
  function develop() { const { renderer } = ctx, was = renderer.getRenderTarget(), clear = renderer.autoClear; renderer.setRenderTarget(shade); renderer.autoClear = false; renderer.render(press, still); renderer.setRenderTarget(was); renderer.autoClear = clear; }

  // ---- the light that has fallen so far (it stays), and the glow of the last moments (it goes) ----
  const GW = Math.round(WIDE / CELL), GH = Math.round(TALL / CELL), kept = new Float32Array(GW * GH), made = new Float32Array(GW * GH), glow = new Float32Array(GW * GH), hot = new Float32Array(GH), bytes2 = new Uint8Array(2 * GW * GH), light = own(new THREE.DataTexture(bytes2, GW, GH, THREE.RGFormat, THREE.UnsignedByteType)); light.minFilter = light.magFilter = THREE.LinearFilter; light.generateMipmaps = false; let touched = true, part = 0; const owed = [0, 0, 0, 0];
  const lamp = {
    // a shot of the rules (or one of the same kind that is only for the eye); flash: how strongly it glows while it passes
    shine(shot, flash = 1, gain = 1, own = true) { // (own: the player's; the rest is only for the eye and does not belong to the cloud one has made)
      const [l, low, r, high] = reachOf(shot), i0 = Math.max(0, Math.floor((l - L) / CELL - 0.5)), i1 = Math.min(GW - 1, Math.ceil((r - L) / CELL)), j0 = Math.max(0, Math.floor((low - LOW) / CELL - 0.5)), j1 = Math.min(GH - 1, Math.ceil((high - LOW) / CELL)), most = 1 / shot.power;
      for (let j = j0; j <= j1; j += 1) { const y = LOW + CELL * (j + 0.5); let any = false;
        for (let i = i0, k = j * GW + i0; i <= i1; i += 1, k += 1) { const more = lightOf(shot, L + CELL * (i + 0.5), y); if (more <= 0) continue; any = true; const v = kept[k] = Math.min(1, kept[k] + more * gain); if (own && v > made[k]) made[k] = v; const g = flash * more * most; if (g > glow[k]) glow[k] = g; }
        if (any) hot[j] = 1; }
      touched = true;
    },
    // once a picture: the glow fades, and so does the light itself if the round is one of those (fade: s in which it loses two thirds; a quarter of the rows each picture is enough); the card gets what changed
    settle(dt, fade = 0) { const less = Math.exp(-dt / 0.2); let any = touched; part = (part + 1) % 4; for (let i = 0; i < 4; i += 1) owed[i] = fade ? owed[i] + dt : 0; const weak = fade ? Math.exp(-owed[part] / fade) : 1; owed[part] = 0;
      for (let j = 0; j < GH; j += 1) { if (weak < 1 && j % 4 === part) for (let k = j * GW, end = k + GW; k < end; k += 1) kept[k] *= weak; else if (!hot[j]) continue; any = true; hot[j] = hot[j] * less < 0.01 ? 0 : hot[j] * less; for (let k = j * GW, end = k + GW; k < end; k += 1) { const g = hot[j] ? glow[k] * less : 0; glow[k] = g; bytes2[2 * k] = 255 * kept[k]; bytes2[2 * k + 1] = 255 * g; } }
      if (any) light.needsUpdate = true; touched = false; },
    // the shake of a bump throws nearly all of it away; all(u): towards everything one has ever seen, for the result
    shake() { for (let k = 0; k < kept.length; k += 1) kept[k] *= 0.1; hot.fill(1); }, all(u) { for (let k = 0; k < kept.length; k += 1) kept[k] += (made[k] - kept[k]) * u; hot.fill(1); }, forget() { made.fill(0); }, share: () => made.reduce((sum, v) => sum + v, 0) / made.length,
    clear() { kept.fill(0); glow.fill(0); hot.fill(0); bytes2.fill(0); touched = true; }, at: (yaw, pitch) => kept[Math.min(GH - 1, Math.max(0, Math.floor((pitch - LOW) / CELL))) * GW + Math.min(GW - 1, Math.max(0, Math.floor((yaw - L) / CELL)))],
  };

  // ---- the points ----
  uniforms.uShade = { value: shade.texture }; uniforms.uLight = { value: light };
  const POINT = (alive) => `uniform sampler2D uDepth, uMap, uShade, uLight; uniform float uTime, uShare, uAll, uTrue, uCut, uSize, uLit, uBand, uShake; uniform vec3 uEye; varying vec3 vColor; varying float vAlpha; ${GLSL}
      void main() { vec2 at = position.xy; float fresh = 0.0, more = 0.0, few = 0.0; vec4 tint = textureLod(uShade, at, 0.0); ${alive}
        float d = metres(uDepth, vec2(at.x, 1.0 - at.y)), yaw = (${L.toFixed(1)} + ${WIDE.toFixed(1)} * at.x) * D, pitch = (${LOW.toFixed(1)} + ${TALL.toFixed(1)} * at.y) * D; vec3 place = uEye + d * vec3(sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)); if (uShake > 0.0) place += uShake * d * 0.12 * sin(vec3(91.7, 57.3, 73.1) * place.yzx + 40.0 * uTime * vec3(1.0, 0.8, 1.2)); vec4 seen = viewMatrix * vec4(place, 1.0);
        vec3 c = (1.6 + 0.8 * uAll) * tint.rgb * tint.rgb; float real = max(more, 1.0 - smoothstep(uTrue - 1.6, uTrue, d)); if (real > 0.0) c = mix(c, textureLod(uMap, at, 0.0).rgb * 1.15 + 0.012, real); // (its distance, or what it really looks like)
        c *= 1.0 + 0.3 * few; c += c * 1.3 * fresh + 0.05 * fresh * fresh; vColor = c; vAlpha = smoothstep(uLit - uBand, uLit - 0.4 * uBand, d) * (1.0 - smoothstep(uCut - 0.5, uCut, place.y)); if (vAlpha < 0.02) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
        float grow = clamp(d / max(0.3, length(seen.xyz)), 0.8, 3.0); gl_Position = projectionMatrix * seen; gl_PointSize = uSize * grow * (0.9 + 0.55 * clamp(1.6 - d / 6.0, 0.0, 1.0) + 0.25 * fresh + 0.12 * more + 0.45 * real) * (1.0 + 0.5 * few); }`; // (the real colours close up to a picture)
  const fragmentShader = `varying vec3 vColor; varying float vAlpha; void main() { vec2 q = gl_PointCoord - 0.5; float a = (1.0 - smoothstep(0.32, 0.5, length(q))) * vAlpha; if (a < 0.05) discard; gl_FragColor = vec4(vColor, a);
        #include <colorspace_fragment>
      }`, ink = (vertexShader) => own(new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, toneMapped: false, vertexShader, fragmentShader }));
  const dots = ink(POINT('vec2 lit = texture2D(uLight, at).rg; fresh = lit.g; few = 1.0 - smoothstep(0.25, 1.0, lit.r); if (max(lit.r, lit.g) * 0.995 * uShare * mix(tint.a, 1.0, max(uAll, clamp(uTrue / 8.0, 0.0, 1.0))) <= position.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }')), dotsFound = ink(`attribute float born; ${POINT('float age = uTime - born; if (age < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; } fresh = exp(-5.0 * age); more = 1.0;')}`);
  // Where the points are, and in which order they light up: a sequence of which every beginning is an even net, so that a tenth of the light shows an even tenth of the cloud. Each
  // point is moved a little, by as much as the net is wide when its turn comes, or a pattern would show.
  const MOST = lowTier ? 260000 : 452000, seat = new Uint16Array(4 * MOST), cloudShape = new THREE.BufferGeometry(); { let h = 7; const roll = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 4294967296 - 0.5; };
    for (let i = 0; i < MOST; i += 1) { const net = Math.min(4, 0.6 * Math.sqrt(WIDE * TALL / (i + 1))), u = (0.7548776662466927 * (i + 1) + net * roll() / WIDE) % 1, v = (0.5698402909980532 * (i + 1) + net * roll() / TALL) % 1; seat[4 * i] = 65535 * Math.max(0, u); seat[4 * i + 1] = 65535 * Math.max(0, v); seat[4 * i + 2] = 65535 * i / MOST; } }
  cloudShape.setAttribute('position', new THREE.BufferAttribute(seat, 4, true)); cloudShape.boundingSphere = new THREE.Sphere(EYE, 100); own(cloudShape); const mesh = new THREE.Points(cloudShape, dots); mesh.frustumCulled = false; mesh.renderOrder = -5;
  const cloud = { mesh, ...lamp, thin(dense) { const n = Math.min(MOST, Math.round(WIDE * TALL * dense)); cloudShape.setDrawRange(0, n); uniforms.uShare.value = n / MOST; } }; // (thin: points in a square degree, as many as the picture needs)
  // a found thing: a dense burst of points in its own colours, each with the moment it appears
  function set(most, material, order) {
    const where = new Uint16Array(2 * most), born = new Float32Array(most), geometry = new THREE.BufferGeometry(), parts = [[new THREE.BufferAttribute(where, 2, true), 2], [new THREE.BufferAttribute(born, 1), 1]]; let count = 0, from = Infinity;
    for (const [a] of parts) a.setUsage(THREE.DynamicDrawUsage); geometry.setAttribute('position', parts[0][0]); geometry.setAttribute('born', parts[1][0]); geometry.setDrawRange(0, 0); geometry.boundingSphere = new THREE.Sphere(EYE, 100);
    const points = new THREE.Points(geometry, material); points.frustumCulled = false; points.renderOrder = order;
    return { mesh: points,
      add(yaw, pitch, time) { if (count === most || yaw <= L || yaw >= R || pitch <= LOW || pitch >= HIGH) return; where[2 * count] = 65535 * (yaw - L) / WIDE; where[2 * count + 1] = 65535 * (pitch - LOW) / TALL; born[count] = time; from = Math.min(from, count); count += 1; },
      flush() { if (from >= count) return; for (const [a, n] of parts) { a.clearUpdateRanges(); a.addUpdateRange(n * from, n * (count - from)); a.needsUpdate = true; } geometry.setDrawRange(0, count); from = Infinity; },
      clear() { count = 0; from = Infinity; geometry.setDrawRange(0, 0); } };
  }
  const found = set(120000, dotsFound, -4);
  // ---- what moves: points that stay where the beam met it, while it drives on; so it leaves a smear behind, as in a real scan of something that does not stand still ----
  const MANY = lowTier ? 12000 : 30000, spotAt = new Float32Array(4 * MANY), tone = new Uint8Array(MANY), smearShape = new THREE.BufferGeometry(), smearAt = new THREE.BufferAttribute(spotAt, 4), smearTone = new THREE.BufferAttribute(tone, 1, true); smearAt.setUsage(THREE.DynamicDrawUsage); smearTone.setUsage(THREE.DynamicDrawUsage); smearShape.setAttribute('position', smearAt); smearShape.setAttribute('spot', smearAt); smearShape.setAttribute('tone', smearTone); smearShape.boundingSphere = new THREE.Sphere(EYE, 100); smearShape.setDrawRange(0, 0); own(smearShape);
  const smearInk = ink(`uniform float uTime, uSize, uCut, uTrace; attribute float tone; attribute vec4 spot; varying vec3 vColor; varying float vAlpha; ${GLSL}
      void main() { float age = uTime - spot.w, d = length(spot.xyz - vec3(0.0, ${EYE.y.toFixed(3)}, 0.0)); vec4 p = vec4(spot.xyz, 1.0), seen = viewMatrix * p; float stays = max(uTrace, 1.0 - 0.75 * smoothstep(0.2, 0.7, age) - 0.25 * smoothstep(0.7, 2.4, age)); vAlpha = stays * (1.0 - smoothstep(uCut - 0.5, uCut, spot.y)); if (vAlpha < 0.03 || age < 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
        float fresh = exp(-3.0 * age); vColor = mix(scaled(d), vec3(1.0, 0.97, 0.9), 0.55 * fresh * (1.0 - uTrace)) * (0.3 + 1.25 * tone) * (1.0 + 1.5 * fresh); gl_Position = projectionMatrix * seen; gl_PointSize = uSize * clamp(d / max(0.3, length(seen.xyz)), 0.8, 3.0) * (1.0 + 0.5 * clamp(1.6 - d / 6.0, 0.0, 1.0)); }`), smear = new THREE.Points(smearShape, smearInk); smear.frustumCulled = false; smear.renderOrder = -3; let next = 0, most = 0, from = 0, fresh = 0, dice = 5; const roll = () => { dice = (Math.imul(dice, 1664525) + 1013904223) >>> 0; return dice / 4294967296; };
  const leave = (x, y, z, light, time) => { spotAt[4 * next] = x; spotAt[4 * next + 1] = y; spotAt[4 * next + 2] = z; spotAt[4 * next + 3] = time; tone[next] = 255 * Math.min(1, light); next = (next + 1) % MANY; fresh += 1; most = Math.min(MANY, most + 1); };
  const moving = { mesh: smear,
    // a robot in the beam: some of the points of its surface that look at the scanner and lie in the light
    touch(r, shot, tries, time) { const c = Math.cos(r.turn), s = Math.sin(r.turn), k = ROVER.long / 254, bare = { x: shot.x, y: shot.y, r: shot.r, power: 1 };
      for (let i = 0; i < tries; i += 1) { const q = 7 * Math.floor(roll() * ROBOT.count), lx = robot[q] * k, ly = robot[q + 1] * k, lz = robot[q + 2] * k, x = r.x + lx * c - lz * s, z = r.z + lx * s + lz * c, y = ly - EYE.y, d = Math.hypot(x, y, z), nx = (robot[q + 3] * c - robot[q + 5] * s) / 127, nz = (robot[q + 3] * s + robot[q + 5] * c) / 127, face = -(nx * x + robot[q + 4] / 127 * y + nz * z) / d; if (face < 0.04) continue; const yaw = Math.atan2(x, -z) / D, pitch = Math.asin(y / d) / D; if (roll() > lightOf(bare, yaw, pitch) || yaw < L || yaw > R || pitch < LOW || distance(yaw, pitch) < d - 0.12) continue; const off = 1 + 0.004 * (roll() - 0.5); leave(x * off, EYE.y + y * off, z * off, (0.25 + 0.75 * face) * (0.45 + 0.55 * (robot[q + 6] + 128) / 255), time); } },
    // and what it carries
    load(t, shot, tries, time) { const bare = { x: shot.x, y: shot.y, r: shot.r, power: 1 }, p = new THREE.Vector3(); for (let i = 0; i < tries; i += 1) { const yaw = t.yaw + t.wide * (roll() - 0.5), pitch = t.pitch + t.high * (roll() - 0.5), far = behind(t, yaw, pitch); if (far !== far || roll() > lightOf(bare, yaw, pitch) || distance(yaw, pitch) < far - 0.12) continue; direction(yaw, pitch, p).multiplyScalar(far).add(EYE); leave(p.x, p.y, p.z, 0.95, time); } },
    flush() { if (!fresh) return; for (const [a, n] of [[smearAt, 4], [smearTone, 1]]) { a.clearUpdateRanges(); if (fresh >= MANY || from + fresh > MANY) a.addUpdateRange(0, n * MANY); else a.addUpdateRange(n * from, n * fresh); a.needsUpdate = true; } smearShape.setDrawRange(0, most); from = next; fresh = 0; },
    clear() { next = most = from = fresh = 0; smearShape.setDrawRange(0, 0); } };
  lay();
  // deep(true): the points hide each other, for the flight, when one no longer looks from the eye
  return { room, cloud, found, moving, uniforms, lay, distance, point, solid(on) { dots.depthWrite = dotsFound.depthWrite = smearInk.depthWrite = on; } };
}
