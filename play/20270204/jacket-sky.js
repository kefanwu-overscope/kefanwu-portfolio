// KEEP YOUR COOL (jacket): the sky and the far land of the three climates. Two pictures for each (the way ahead sharp, the rest round behind), made by tools/studio-play-20270119/jacket/sky.py;
// from their lowest line comes the colour of the horizon, into which everything in the scene fades, and from each whole sky the light for the bike and its rider.
import * as THREE from 'three';
import { AIR, CLIMATE, END, NAMES, NOISE, PEAK } from './jacket-shade.js';

const FOLDER = (name) => new URL(`../../assets/play/${/blizzard|volcano/.test(name) ? '20270129' : /-back/.test(name) ? '20270124' : '20270123'}/jacket/`, import.meta.url).href, LOW = -4, HIGH = 36, FRONT = 140; // degrees, as sky.py has them

async function picture(name, { signal, wide = 0 }) {
  const answer = await fetch(FOLDER(name) + name, { signal }); if (!answer.ok) throw new Error(`${name}: ${answer.status}`); const blob = await answer.blob(), options = { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' };
  let bitmap = await createImageBitmap(blob, options); if (wide && bitmap.width > wide) { const small = await createImageBitmap(blob, { ...options, resizeWidth: wide, resizeHeight: Math.round(bitmap.height * wide / bitmap.width), resizeQuality: 'high' }); bitmap.close(); bitmap = small; } return bitmap;
}
export function textureOf(bitmap, { mips = false, repeat = false } = {}) { const t = new THREE.Texture(bitmap); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; t.addEventListener('dispose', () => bitmap.close?.()); return t; }

export async function loadSkies({ signal, simple = false } = {}) {
  const parts = await Promise.all([...NAMES.flatMap((name) => [picture(`${name}-front.webp`, { signal, wide: simple ? 1536 : 0 }), picture(`${name}-back.webp`, { signal })]), picture('wall.webp', { signal, wide: simple ? 1024 : 0 })]);
  return { skies: Object.fromEntries(NAMES.map((name, k) => [name, { front: parts[2 * k], back: parts[2 * k + 1] }])), wall: parts[6] };
}
// one line of the horizon for each climate, all round: [right of the road's way -180 .. 180], stored like the pictures
function stripOf(skies) {
  const W = 256, data = new Uint8Array(W * 3 * 4), canvas = document.createElement('canvas'), pen = canvas.getContext('2d', { willReadFrequently: true });
  NAMES.forEach((name, row) => {
    const read = (bitmap) => { canvas.width = 256; canvas.height = 64; pen.save(); pen.translate(0, 64); pen.scale(1, -1); pen.drawImage(bitmap, 0, 0, 256, 64); pen.restore(); const y = Math.round((HIGH - (name === 'volcano' ? 1.6 : 1.2)) / (HIGH - LOW) * 64); return pen.getImageData(0, y - 1, 256, 1).data; }, front = read(skies[name].front), back = read(skies[name].back), line = [];
    for (let k = 0; k < W; k++) { const az = (k + 0.5) / W * 360 - 180, inFront = Math.abs(az) < FRONT / 2, u = inFront ? az / FRONT + 0.5 : (((az + 360) % 360) - 180) / (360 - FRONT) + 0.5, from = inFront ? front : back, i = Math.min(255, Math.max(0, Math.round(u * 255))) * 4; line.push([from[i], from[i + 1], from[i + 2]]); }
    for (let k = 0; k < W; k++) { const sum = [0, 0, 0]; let all = 0; for (let j = -14; j <= 14; j++) { const w = Math.exp(-j * j / 70), p = line[(k + j + W) % W]; all += w; for (let c = 0; c < 3; c++) sum[c] += w * p[c]; } const at = (row * W + k) * 4; for (let c = 0; c < 3; c++) data[at + c] = sum[c] / all; data[at + 3] = 255; }
  });
  const own = { blizzard: [90, 94, 97], volcano: null, desert: null }; // in the blizzard everything fades into bright snow, not into the clear air of its picture
  for (const [name, c] of Object.entries(own)) if (c) for (let k = 0; k < W; k++) { const at = (NAMES.indexOf(name) * W + k) * 4, lit = 1 + 0.10 * Math.cos(((k + 0.5) / W * 360 - 180 + 22) * Math.PI / 180); for (let j = 0; j < 3; j++) data[at + j] = Math.min(255, c[j] * lit * (j === 0 ? 1.0 + 0.02 * (lit - 1) * 10 : 1)); }
  const t = new THREE.DataTexture(data, W, 3); t.wrapS = THREE.RepeatWrapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t;
}

export function createSky({ air, skies }) {
  const textures = Object.fromEntries(NAMES.map((name) => [name, { front: textureOf(skies[name].front), back: textureOf(skies[name].back) }])), strip = stripOf(skies); air.u.uStrip.value = strip;
  const pick = (name) => textures[name], uniforms = { ...air.u, uFrontA: { value: pick('desert').front }, uBackA: { value: pick('desert').back }, uFrontB: { value: pick('desert').front }, uBackB: { value: pick('desert').back }, uFire: { value: 0 } };
  const material = new THREE.ShaderMaterial({ name: 'sky', side: THREE.BackSide, depthWrite: false, uniforms, vertexShader: 'varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }', fragmentShader: `${NOISE}\n${AIR}
varying vec3 vWay; uniform sampler2D uFrontA; uniform sampler2D uBackA; uniform sampler2D uFrontB; uniform sampler2D uBackB; uniform float uFire;
vec3 far(sampler2D front, sampler2D back, float az, float el) { float v = clamp((el - ${LOW}.0) / ${HIGH - LOW}.0, 0.003, 0.997); vec3 c; if (abs(az) < ${FRONT / 2}.0) c = texture2D(front, vec2(az / ${FRONT}.0 + 0.5, v)).rgb; else { float b = az > 0.0 ? az - 180.0 : az + 180.0; c = texture2D(back, vec2(b / ${360 - FRONT}.0 + 0.5, v)).rgb; } return c * c * ${PEAK.toFixed(1)}; }
void main() {
	vec3 dir = normalize(vWay); float az = degrees(atan(-dir.x, dir.z)), el = degrees(asin(clamp(dir.y, -1.0, 1.0)));
	vec3 a = far(uFrontA, uBackA, az, el), c = a; float over = smoothstep(0.40, 0.60, uPair.z); if (over > 0.001) c = mix(a, far(uFrontB, uBackB, az, el), over);
	float fire = (uPair.x > 1.5 ? 1.0 - uPair.z : 0.0) + (uPair.y > 1.5 ? uPair.z : 0.0); // the mountain breathes: its fire swells and falls
	if (fire > 0.0) { vec2 q = vec2(az - 5.0, el - 14.0); float beat = 0.55 * sin(uTime * 1.9) + 0.30 * sin(uTime * 4.7 + 1.0) + 0.15 * sin(uTime * 11.0); c += c * fire * exp(-dot(q, q) / 60.0) * (0.35 + 0.35 * beat); c += vec3(1.5, 0.35, 0.05) * fire * exp(-dot(q, q) / 210.0) * (0.05 + 0.04 * beat); }
	vec3 low = horizon(dir); float cover = max(uFog.z * (1.0 - 0.42 * smoothstep(4.0, 34.0, el)), smoothstep(0.9, -1.2, el));
	float puff = fbm(vec2(az * 0.055 + uTime * 0.35, el * 0.16 - uTime * 0.10)); vec3 snow = low * (0.94 + 0.16 * puff + 0.75 * uFog.w * (puff - 0.55)); float s = max(0.0, dot(dir, uSun)); float cold = (uPair.x == 1.0 ? 1.0 - uPair.z : 0.0) + (uPair.y == 1.0 ? uPair.z : 0.0); snow += uSunLight * (0.80 * pow(s, 260.0) + 0.34 * pow(s, 30.0)) * (1.0 - uFog.w);
	c = mix(c, mix(low, snow, uFog.z), cover); { float lobe = pow(max(0.0, dot(normalize(vec3(dir.x, 0.30 * dir.y, dir.z)), uNextWay)), 7.0) * exp(-max(0.0, dir.y) * 5.0); c = mix(c, uNext.rgb, uNext.w * lobe * 0.9 * (1.0 - cover)); }
	c += uSunLight * pow(s, 420.0) * 3.0 * (1.0 - cover) * (1.0 - fire) * (1.0 - cold);
	c += (hash1(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 190.0 * (0.4 + c); gl_FragColor = vec4(c, 0.12); // (alpha: how much the rush may pull at it. What is far away does not move by)
	${END}
}` });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), material); mesh.name = 'sky'; mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.onBeforeRender = () => {};
  return { mesh, uniforms, strip,
    set(from, to) { uniforms.uFrontA.value = pick(from).front; uniforms.uBackA.value = pick(from).back; uniforms.uFrontB.value = pick(to).front; uniforms.uBackB.value = pick(to).back; },
    // the light all round, for the finished surfaces of the bike: a small picture of each sky over its own ground
    lights(renderer) {
      const maker = new THREE.PMREMGenerator(renderer), out = {}, scene = new THREE.Scene(), ground = new THREE.Mesh(new THREE.CircleGeometry(60, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false })), glow = new THREE.Mesh(new THREE.SphereGeometry(1.2, 12, 8), new THREE.MeshBasicMaterial({ toneMapped: false })), tone = renderer.toneMapping; ground.position.y = -1.2; const same = mesh.clone(); same.scale.setScalar(20); scene.add(same, ground, glow); renderer.toneMapping = THREE.NoToneMapping;
      const kept = { pair: air.u.uPair.value.clone(), fog: air.u.uFog.value.clone(), next: air.u.uNext.value.w }; for (const name of NAMES) { const c = CLIMATE[name]; air.set({ from: name, to: name, m: 0, time: 0 }); this.set(name, name); ground.material.color.setRGB(...(name === 'volcano' ? [0.46, 0.150, 0.040] : c.floor.map((v) => v * 1.6))); glow.visible = name !== 'blizzard'; glow.position.copy(c.sun).multiplyScalar(12); glow.material.color.setRGB(c.light[0] * 9, c.light[1] * 9, c.light[2] * 9); out[name] = maker.fromScene(scene, 0.03, 0.1, 100); }
      air.u.uPair.value.copy(kept.pair); air.u.uFog.value.copy(kept.fog); air.u.uNext.value.w = kept.next; renderer.toneMapping = tone; ground.geometry.dispose(); ground.material.dispose(); glow.geometry.dispose(); glow.material.dispose(); maker.dispose(); return out;
    },
    dispose() { mesh.geometry.dispose(); material.dispose(); strip.dispose(); for (const t of Object.values(textures)) { t.front.dispose(); t.back.dispose(); } mesh.removeFromParent(); } };
}
