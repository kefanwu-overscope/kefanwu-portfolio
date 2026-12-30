// GROWTH SPURT: whom one fetches. A little robot of turned and polished metal, like a good model on a shelf: steel body and helmet, brass rings and screws, a deep glass
// eye with a ring of light in it, a small gauge on its chest, a key in its back.
// 0.3 high here; the scene makes it as high as vine-core.js says (SIZE.toy). Its front looks to +z here, which is the way to the mouth.
import * as THREE from 'three';
import { ball, box, clamp, dice, dress, join, LOOK, mix, paintMaterial, rod, smooth } from './vine-kit.js';

const PI = Math.PI, look = (color, rough, metal = 1, glow = 0) => ({ color, rough, metal, glow });
const BRIGHT = look([0.9, 0.905, 0.91], 0.07), SATIN = look([0.62, 0.63, 0.65], 0.27), GUN = look([0.1, 0.105, 0.115], 0.26), BRASS = look([0.95, 0.64, 0.25], 0.13), DARK = look([0.012, 0.013, 0.016], 0.42, 0), FACE = look([0.86, 0.87, 0.88], 0.35, 0), NEEDLE = look([0.75, 0.02, 0.012], 0.35, 0);
// (the profile may be given from either end: it is turned so that its outside looks outward, a flat disc up)
const lathe = (points, paint, { at = [0, 0, 0], sides = 56, rot = null, scale = null } = {}) => { let sum = 0; points.forEach(([q, y], i) => { if (i) sum += (q + points[i - 1][0]) * (y - points[i - 1][1]); }); const profile = sum < -1e-12 || (Math.abs(sum) <= 1e-12 && points[0][0] < points.at(-1)[0]) ? [...points].reverse() : points; return dress(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides), paint, at, rot, scale); };
const hoop = (r, thick, paint, at, { rot = null, scale = null, sides = 48 } = {}) => dress(new THREE.TorusGeometry(r, thick, 8, sides), paint, at, rot, scale), FLAT = [PI / 2, 0, 0];
const curve = (n, make) => Array.from({ length: n + 1 }, (unused, i) => make(i / n));
const screw = (x, y, z, rot, r = 0.0034) => [dress(new THREE.CylinderGeometry(r, r * 1.08, 0.0026, 6), SATIN, [x, y, z], rot)]; // six sided

export function createToy() {
  const paint = paintMaterial(), group = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), arms = [new THREE.Group(), new THREE.Group()];
  // polished by hand: here and there a hair of a scratch, and a slow change in how it shines
  const n = 256, r = dice(4), data = new Uint8Array(n * n * 4).fill(255), scratch = new Float32Array(n * n); for (let i = 0; i < 70; i++) { let x = r() * n, y = r() * n; const a = r() * 6.3, much = 0.12 + 0.2 * r(), long = 10 + r() * 50; for (let k = 0; k < long; k++) { x += Math.cos(a); y += Math.sin(a); scratch[((Math.floor(y) % n + n) % n) * n + ((Math.floor(x) % n + n) % n)] = much; } } for (let i = 0; i < n * n; i++) data[4 * i] = data[4 * i + 1] = data[4 * i + 2] = 255 * clamp(0.5 + 0.06 * Math.sin(i / n / 256 * 2 * PI) + 0.05 * (r() - 0.5) + scratch[i]);
  const wear = new THREE.DataTexture(data, n, n); wear.wrapS = wear.wrapT = THREE.RepeatWrapping; wear.magFilter = THREE.LinearFilter; wear.minFilter = THREE.LinearMipmapLinearFilter; wear.generateMipmaps = true; wear.needsUpdate = true;
  const base = paint.onBeforeCompile; paint.onBeforeCompile = (shader) => { base(shader); shader.uniforms.uWear = { value: wear }; shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTin;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTin = position;'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTin; uniform sampler2D uWear;').replace('#include <lights_physical_fragment>', 'float tin = texture2D(uWear, vTin.xy * 5.0 + vTin.zz * vec2(3.1, 4.7)).r; roughnessFactor = clamp(roughnessFactor + (tin - 0.5) * 0.32, 0.05, 1.0);\n#include <lights_physical_fragment>'); }; paint.customProgramCacheKey = () => 'vine metal';
  const add = (to, list, cast = true) => { const m = new THREE.Mesh(join(list), paint); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };

  // legs of dark rings, boots turned from the full
  const list = []; for (const x of [-0.027, 0.027]) {
    list.push(lathe([[0, 0], [0.0225, 0], [0.0235, 0.0015], [0.0235, 0.0045], [0.0225, 0.006]], GUN, { at: [x, 0, 0.007], scale: [1, 1, 1.36], sides: 36 }), lathe([[0.0222, 0.006], ...curve(8, (t) => [0.0222 * Math.cos(t * PI / 2 * 0.86) ** 0.75, 0.0065 + 0.0215 * Math.sin(t * PI / 2)])], BRIGHT, { at: [x, 0, 0.007], scale: [1, 1, 1.36], sides: 36 }), hoop(0.0118, 0.0022, BRASS, [x, 0.0275, 0.0045], { rot: FLAT, sides: 24 }));
    for (let k = 0; k < 4; k++) list.push(hoop(0.0088, 0.0032, GUN, [x, 0.0315 + 0.0052 * k, 0.002], { rot: FLAT, sides: 20 })); }
  // body: below satin, above polished, a brass ring where they meet, six screws round its foot
  const DEEP = 0.82, round = (t) => 0.0575 * Math.sin(PI * (0.075 + 0.85 * t)) ** 0.46, up = (t) => 0.05 + 0.115 * t; // (its own turned shape, a little less deep than wide)
  list.push(lathe([[0, up(0)], ...curve(8, (t) => [round(t * 0.4), up(t * 0.4)])], SATIN, { scale: [1, 1, DEEP] }), lathe([...curve(16, (t) => [round(0.4 + t * 0.6), up(0.4 + t * 0.6)]), [0, up(1)]], BRIGHT, { scale: [1, 1, DEEP] }), hoop(round(0.4), 0.0024, BRASS, [0, up(0.4), 0], { rot: FLAT, scale: [1, DEEP, 1], sides: 64 }), hoop(round(0.05) + 0.0004, 0.0018, GUN, [0, up(0.05), 0], { rot: FLAT, scale: [1, DEEP, 1], sides: 56 }));
  for (let i = 0; i < 10; i++) { const a = (i + 0.5) / 10 * 2 * PI, q = round(0.24), x = Math.sin(a) * q, z = Math.cos(a) * q * DEEP; list.push(...screw(x, up(0.24), z, [PI / 2, 0, -a], 0.0026)); }
  // on its chest a small round gauge: brass ring, light face, marks, a red needle
  const chest = [0, 0.1235, 0.0452], tip = -0.12; list.push(lathe([[0, -0.006], [0.0178, -0.006], [0.0192, -0.004], [0.0192, 0.002], [0.0178, 0.0042], [0.0158, 0.0042], [0.015, 0.0026]], BRASS, { at: chest, rot: [PI / 2 + tip, 0, 0], sides: 36 }), dress(new THREE.CircleGeometry(0.0154, 32), FACE, [0, 0.1235 + 0.0026 * Math.sin(-tip), 0.0452 + 0.0024], [tip, 0, 0]));
  for (let i = 0; i <= 8; i++) { const a = (-0.75 + 1.5 * i / 8) * PI * 0.92; list.push(box([i % 4 ? 0.0009 : 0.0015, i % 4 ? 0.0024 : 0.0036, 0.0006], [Math.sin(a) * 0.0122, 0.1238 + Math.cos(a) * 0.0122, 0.0482 - Math.cos(a) * 0.0122 * 0.12], DARK, { r: 0, rot: [tip, 0, -a] })); }
  list.push(box([0.0013, 0.0125, 0.0007], [0.0026, 0.1282, 0.0483], NEEDLE, { r: 0, rot: [tip, 0, -0.52] }), lathe([[0, 0.0016], [0.0021, 0.001], [0.0021, 0]], GUN, { at: [0, 0.1238, 0.0478], rot: [PI / 2 + tip, 0, 0], sides: 16 }));
  // the key in its back
  list.push(rod(0.0042, 0.03, 'z', [0, 0.112, -0.058], BRASS, { sides: 20 }), lathe([[0.0042, -0.004], [0.0092, -0.004], [0.0098, -0.002], [0.0098, 0.002], [0.0092, 0.004], [0.0042, 0.004]], BRASS, { at: [0, 0.112, -0.0475], rot: FLAT, sides: 28 }), ...[-1, 1].map((s) => hoop(0.0105, 0.0028, BRASS, [s * 0.0128, 0.112, -0.0735], { scale: [1, 0.86, 1], sides: 24 })));
  // neck
  for (let k = 0; k < 3; k++) list.push(hoop(0.0165, 0.0036, GUN, [0, 0.1665 + 0.0055 * k, 0], { rot: FLAT, sides: 28 })); list.push(hoop(0.0205, 0.0026, BRASS, [0, 0.1645, 0], { rot: FLAT, sides: 40 })); add(body, list);

  // head: a helmet, wider than high, a deep round window in a ring with screws, a boss on either side, an eye to lift it by
  const HIGH = 0.053, dome = curve(24, (t) => { const a = -PI / 2 * 0.86 + t * PI * 0.93; return [0.0555 * Math.max(0, Math.cos(a)) ** 0.72, HIGH + 0.0445 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.86]; });
  const helmet = [lathe([...dome.filter(([q]) => q > 0.0005), [0, HIGH + 0.0445]], BRIGHT, { sides: 60, scale: [1, 1, 0.92] }), hoop(0.0372, 0.003, BRASS, [0, HIGH - 0.0405, 0], { rot: FLAT, sides: 48, scale: [1, 0.94, 1] })];
  helmet.push(lathe([[0.0318, -0.012], [0.0405, -0.012], [0.0412, -0.01], [0.0412, 0.0052], [0.0398, 0.0074], [0.0342, 0.0074], [0.0325, 0.0058], [0.0318, 0.002]], BRASS, { at: [0, HIGH, 0.046], rot: FLAT, sides: 52 }), lathe([[0, 0.0], [0.0322, 0.0]], DARK, { at: [0, HIGH, 0.0405], rot: FLAT, sides: 40 })); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 2 * PI; helmet.push(...screw(Math.sin(a) * 0.0372, HIGH + Math.cos(a) * 0.0372, 0.0542, FLAT, 0.0025)); }
  for (const x of [-1, 1]) helmet.push(lathe([[0, 0.012], [0.0072, 0.012], [0.0078, 0.0112], [0.0078, 0.0076], [0.013, 0.0076], [0.0145, 0.006], [0.0145, 0]], BRASS, { at: [x * 0.051, HIGH, -0.002], rot: [0, 0, -x * PI / 2], sides: 26 }), ...screw(x * 0.064, HIGH, -0.002, [0, 0, PI / 2], 0.0046));
  helmet.push(lathe([[0.0105, 0], [0.0105, 0.0024], [0.0092, 0.0036], [0.0052, 0.0036], [0.0048, 0.0062], [0, 0.0062]], BRASS, { at: [0, HIGH + 0.0432, 0], sides: 24 }), hoop(0.0062, 0.0018, SATIN, [0, HIGH + 0.0545, 0], { sides: 28 })); add(head, helmet);
  // the window: dark glass, a little arched; behind it a ring of light and a small bright middle
  const eyePicture = eye(), lens = new THREE.Mesh(new THREE.SphereGeometry(0.0445, 36, 10, 0, 2 * PI, 0, PI * 0.254).rotateX(PI / 2).translate(0, HIGH, 0.0095), new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.03, metalness: 0, emissive: 0xffffff, emissiveMap: eyePicture, emissiveIntensity: 2, envMapIntensity: 1.5 })); { const p = lens.geometry.attributes.position, uv = lens.geometry.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / 0.0645, 0.5 + (p.getY(i) - HIGH) / 0.0645); } head.add(lens); head.position.y = 0.172;
  // arms: a brass boss, a polished ball, dark rings, a polished cuff, three fingers
  arms.forEach((arm, i) => { const x = i ? 1 : -1, q = x * 0.0045, parts = [ball(0.0142, [0, 0, 0], BRIGHT, { sides: 24 }), rod(0.0062, 0.02, 'y', [q, -0.018, 0], SATIN, { sides: 14 }), ball(0.0088, [q, -0.0315, 0], BRASS, { sides: 16 }), lathe([[0.006, -0.0615], [0.0104, -0.0615], [0.0112, -0.06], [0.0104, -0.0415], [0.0082, -0.0375], [0.004, -0.0365]], BRIGHT, { at: [q, 0, 0], sides: 24 }), hoop(0.0106, 0.0013, BRASS, [q, -0.0585, 0], { rot: FLAT, sides: 28 }), ball(0.0068, [q, -0.063, 0], GUN, { sides: 12 })]; for (const a of [0.5, 0.5 + 2 * PI / 3, 0.5 + 4 * PI / 3]) parts.push(rod(0.0021, 0.0135, 'y', [q + Math.cos(a) * 0.0068, -0.0705, Math.sin(a) * 0.0068], SATIN, { sides: 7 }), ball(0.0025, [q + Math.cos(a) * 0.0068, -0.0775, Math.sin(a) * 0.0068], SATIN, { sides: 8 }));
    add(arm, parts); arm.position.set(x * 0.0635, 0.146, 0); body.add(arm); add(body, [lathe([[0, 0.006], [0.0098, 0.006], [0.0112, 0.0045], [0.0112, 0]], BRASS, { at: [x * 0.0485, 0.146, 0], rot: [0, 0, -x * PI / 2], sides: 20 })]); });
  body.add(head); group.add(body);

  // The round stand it is shown on, black and mirror bright, with a line of light: for the end of a good run. Its top is at 0.
  const plinth = new THREE.Mesh(join([lathe([[0, 0], [0.092, 0], [0.096, -0.004], [0.096, -0.012]], { ...LOOK.ink, rough: 0.1 }, { sides: 72 }), hoop(0.0972, 0.0026, { ...LOOK.lampGreen, glow: 0.7 }, [0, -0.0145, 0], { rot: FLAT, sides: 72 }), lathe([[0.096, -0.017], [0.106, -0.017], [0.111, -0.021], [0.111, -0.041], [0.107, -0.045], [0, -0.045]], SATIN, { sides: 72 })]), paint); plinth.receiveShadow = plinth.castShadow = true; plinth.visible = false;

  let yaw = 0, nod = 0, sunk = 0; const waiting = new THREE.Color(0.62, 0.86, 1), safe = new THREE.Color(0.3, 1, 0.42), now = new THREE.Color();
  // near 0..1 (the tip is close: it lifts an arm), held 0..1, duck 0..1 (legs and neck give way: metal does not squash), look: where its face turns (radians, 0 to the mouth), lamp 0..1, wave: an arm up for joy
  function pose({ time = 0, dt = 0, near = 0, held = 0, duck = 0, look: way = 0, lamp = 1, wave = 0, reduced = false } = {}) {
    const k = 1 - Math.exp(-9 * dt), lift = Math.max(near * (1 - held), wave), swing = reduced ? 0 : 0.2 * Math.sin(time * 5.2); yaw += (way - yaw) * k; sunk += (duck - sunk) * (1 - Math.exp(-22 * dt)); nod += ((held ? 0.12 : -0.07) - nod) * k;
    head.rotation.set(nod + 0.3 * sunk, yaw, reduced ? 0 : 0.035 * Math.sin(time * 1.3) * (1 - held)); head.position.y = 0.172 - 0.012 * sunk; body.position.y = -0.009 * sunk;
    arms[1].rotation.set(mix(0, -0.95, held * (1 - wave)), 0, mix(0.14 + lift * (2.35 + swing), 0.5, held * (1 - wave))); arms[0].rotation.set(mix(0, -0.95, held * (1 - wave)), 0, -mix(0.14, 0.5, held * (1 - wave)));
    now.copy(waiting).lerp(safe, smooth(held)); lens.material.emissive.copy(now); lens.material.emissiveIntensity = 2.6 * lamp;
  }
  const shaded = []; group.traverse((o) => { if (o.castShadow) shaded.push(o); });
  pose({ dt: 1 }); return { group, plinth, pose, shade(on) { for (const one of shaded) one.castShadow = on; }, reset() { yaw = nod = sunk = 0; plinth.visible = false; }, dispose() { wear.dispose(); eyePicture.dispose(); } };
}
// What shines behind the glass: a ring of small lamps, a finer one inside it, a bright middle.
function eye() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); const glow = g.createRadialGradient(128, 128, 0, 128, 128, 118); glow.addColorStop(0, 'rgba(255,255,255,0.3)'); glow.addColorStop(0.55, 'rgba(255,255,255,0.05)'); glow.addColorStop(0.78, 'rgba(255,255,255,0.13)'); glow.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = glow; g.fillRect(0, 0, 256, 256);
  g.lineWidth = 11; g.strokeStyle = 'rgba(255,255,255,0.95)'; for (let i = 0; i < 24; i++) { g.beginPath(); g.arc(128, 128, 92, (i + 0.09) / 24 * 2 * PI, (i + 0.91) / 24 * 2 * PI); g.stroke(); } g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.arc(128, 128, 62, 0, 7); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(128, 128, 17, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(128, 128, 30, 0, 7); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
