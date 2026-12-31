// The export side's own look at its files, without the hall page: paint x light, lights, pictures, and nothing else (no mirror, no bloom).
// ?files=far shows the far copies; ?mode=light|normal|uv|tri shows one thing alone; window.__shot({ position, target, fov }) in the hall's axes.
import * as THREE from 'three'; import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'; import { unpack, unzip } from './files-read.js';
const q = new URLSearchParams(location.search), base = new URL(q.get('base') || '../../../../assets/play/20270204/hall/', location.href), mode = q.get('mode') || '', MODES = { '': 0, light: 1, normal: 2, uv: 3, tri: 4, mat: 5 };
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('stage'), antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(45.72, 1, .05, 60);
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = +(q.get('exposure') || 1.6); scene.background = new THREE.Color(.004, .0045, .005);
const read = async (f) => unpack(await unzip(await (await fetch(new URL(f, base))).arrayBuffer())), manifest = await (await fetch(new URL('manifest.json', base), { cache: 'no-store' })).json(), pal = manifest.palette, data = new Float32Array(pal.length * 8);
pal.forEach((r, i) => { data.set([...r.color, { paint: 0, neon: 1, glow: 2, lit: 3 }[r.kind]], 8 * i); data.set([r.rough, r.metal, r.coat, r.see], 8 * i + 4); });
const palette = new THREE.DataTexture(data, 2, pal.length, THREE.RGBAFormat, THREE.FloatType); palette.needsUpdate = true;
const VERT = `attribute vec2 _mat; attribute vec4 _light; attribute vec2 uv1; uniform float vRange, curve; varying vec3 n, w, vl; varying vec2 a, b; flat varying int row;
void main() { n = normalize(mat3(modelMatrix) * normal); vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; a = uv; b = uv1; row = int(_mat.x + .5); vl = vRange * pow(_light.rgb, vec3(curve)); gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = `uniform sampler2D palette, map, lightMap, gainMap; uniform int kind, mode; uniform float range, curve, power, gamma, own; varying vec3 n, w, vl; varying vec2 a, b; flat varying int row;
void main() { vec3 N = normalize(n), V = normalize(cameraPosition - w); vec4 c = texelFetch(palette, ivec2(0, row), 0), r = texelFetch(palette, ivec2(1, row), 0); vec3 L = vec3(.8 + .2 * N.y); LIGHT
  float f = clamp(dot(N, V), 0., 1.); vec3 col;
  if (kind == 0) { if (c.a > .5 && c.a < 1.5) { float k = pow(f, 1.6); col = mix(c.rgb, .55 * c.rgb + .45, .62 * k) * r.w * mix(.55, 1.5, k); } else if (c.a > 1.5 && c.a < 2.5) col = c.rgb * r.w; else col = c.rgb * L * (1. - .75 * r.y) ; }
  else if (kind == 1) { vec3 t = texture2D(map, a).rgb; col = t * (L + own); } else if (kind == 2) { vec3 t = texture2D(map, a).rgb; col = pow(t, vec3(gamma)) * power; } else col = vec3(.02);
  if (mode == 1) col = L * .5; if (mode == 2) col = N * .5 + .5; if (mode == 3) col = vec3(fract(b * 64.), .2) * .8; if (mode == 4) { vec3 g = normalize(cross(dFdx(w), dFdy(w))); col = (g * .5 + .5) * .6; } if (mode == 5) col = fract(vec3(row) * vec3(.37, .61, .83)) * .8;
  gl_FragColor = vec4(col, kind == 3 ? .12 : 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const texture = (name) => { const p = manifest.pictures[name]; if (!p) return null; const t = new THREE.TextureLoader().load(new URL(p.file, base).href, () => { waiting--; }); waiting++; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }; let waiting = 0; const pics = {};
const plain = (f, small) => { const t = new THREE.TextureLoader().load(new URL(f, base).href, () => { waiting--; }); waiting++; t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; };
const files = (q.get('files') || manifest.zones.map((z) => z.id).join(',')).split(','), stats = { triangles: 0, meshes: 0 };
for (const id of files) {
  const [name, copy] = id.split('.'), zone = manifest.zones.find((z) => z.id === name), light = zone.light, gltf = { scene: new THREE.Group() }, maps = light && !q.has('dark') ? { map: plain(light[q.get('light') || 'file'] || light.file), gain: light.gain ? plain(light.gain) : null } : null;
  for (const file of [copy ? zone.far.file : zone.file, ...(zone.loose || []).filter((l) => l.side === (copy ? 'far' : 'near') || !copy && l.side === 'far' && !zone.loose.some((x) => x.item === l.item && x.side === 'near')).map((l) => l.file)]) gltf.scene.add((await new GLTFLoader().parseAsync(await read(file), '')).scene);
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return; stats.meshes++; stats.triangles += o.geometry.index.count / 3; const far = !!o.geometry.attributes.color, name = o.material.name, kind = { print: 1, screen: 2, glass: 3 }[(o.name.match(/(print|screen|glass|floor|paint)\d*(_\d+)?$/) || [])[1]] || 0, pic = manifest.pictures[name];
    if (pic && !(name in pics)) pics[name] = texture(name);
    if (far && kind !== 2) { o.material = new THREE.ShaderMaterial({ vertexShader: 'attribute vec4 color; varying vec3 c; varying vec2 a; void main() { a = uv; c = 4. * color.rgb * color.rgb; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 c; varying vec2 a; uniform sampler2D map; uniform int kind; void main() { gl_FragColor = vec4(kind == 1 ? c * texture2D(map, a).rgb : c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}', uniforms: { map: { value: pics[name] || null }, kind: { value: kind } } }); return; }
    const LIGHT = maps ? (maps.gain ? 'float g = texture2D(gainMap, b).r; L = texture2D(lightMap, b).rgb; L = L * L * g * g * range + vl;' : 'L = range * pow(texture2D(lightMap, b).rgb, vec3(curve)) + vl;') : '';
    o.material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG.replace('LIGHT', LIGHT), transparent: kind === 3, depthWrite: kind !== 3, uniforms: { palette: { value: palette }, map: { value: pics[name] || null }, lightMap: { value: maps?.map || null }, gainMap: { value: maps?.gain || null }, kind: { value: kind }, mode: { value: MODES[mode] }, range: { value: light?.range || 1 }, vRange: { value: light?.vertexRange || 0 }, curve: { value: light?.curve || 1 }, power: { value: pic?.power || 1 }, gamma: { value: pic?.gamma || 1 }, own: { value: pic?.own || 0 } } });
  });
  scene.add(gltf.scene);
}
window.__stats = stats; window.__scene = scene; window.__shot = async ({ position = [0, .8, 1.65], target = [-.16, 9, 2], fov = 45.72 } = {}) => {
  while (waiting > 0) await new Promise((r) => setTimeout(r, 30)); renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = fov; camera.updateProjectionMatrix(); camera.position.set(position[0], position[2], -position[1]); camera.lookAt(target[0], target[2], -target[1]); renderer.render(scene, camera); return { ...stats, calls: renderer.info.render.calls, drawn: renderer.info.render.triangles };
};
window.__ready = true;
