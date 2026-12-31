// The arcade hall, for every game that is played in it: what stands behind (truly out of focus) and what metal, glass and varnish mirror. One set of pictures for all, chosen by the machine's place; made from the
// hall's own scene by tools/studio-play-20270119/light-hall.py. How to use it, sizes and costs: tools/studio-play-20270119/light.md.
//   const hall = await loadHall(ctx, 'weld');
//   scene.add(hall.backdrop({ origin: [7.62, 6.45, 0.9], turn: -78 + 180, unit: 27, exposure: LOOK }).mesh);      // before anything else of the scene is made; it is drawn first
//   scene.environment = hall.mirror({ turn: -78 + 180 });
// A picture lies on a box of the hall's true size: floor, walls and machines go by as they would when the camera moves.
// Where a game stands: origin: the point of the hall (x to the right of the doors' axis, y into the hall, z up; metres) where the game's 0, 0, 0 is; turn: degrees to the left the game is turned: at 0 the game's x is the
// hall's x and one looks (the game's -z) into the hall, along its y; unit: units of the game in a metre.
import * as THREE from 'three';
import { UNFILM, lookOf, numberOf } from './light-film.js';
import { apart, quiet } from './light-room.js';
import { loadPicture } from './light-surface.js';

const FOLDER = new URL('../../assets/play/20270203/round/', import.meta.url).href, PI = Math.PI;
export const ROOM = Object.freeze({ low: [-8.5, 0, 0], high: [8.5, 22.1, 4.5] });
// where each picture was taken (light-hall.json), and how the machine stands there: at and turn as in the hall's plan
export const PLACES = Object.freeze({
  line: { eye: [3.4, 16.35, 1.22], at: [3.4, 16.35], turn: -38 }, weld: { eye: [7.376, 6.398, 1.25], at: [7.62, 6.45], turn: -78 }, carbon: { eye: [7.22, 9.15, 1.5], at: [7.52, 9.15], turn: -90 },
  stretch: { eye: [7.45, 21.55, 1.25], at: [7.15, 21.4], turn: 0 }, 'stretch-far': { eye: [8.2, 17.0, 1.85], at: [7.15, 21.4], turn: 0 }, scan: { eye: [0, 21.2, 1.55], at: [0, 21.2], turn: 0 },
  'vine-start': { eye: [7.372, 19.07, 1.414], at: [8.02, 17.85], turn: 180 }, 'vine-1': { eye: [7.75, 17.7, 1.3], at: [8.02, 17.85], turn: 180 }, 'vine-2': { eye: [7.75, 13.2, 1.3], at: [8.02, 17.85], turn: 180 }, 'vine-3': { eye: [7.75, 8.8, 1.3], at: [8.02, 17.85], turn: 180 }, 'vine-4': { eye: [7.75, 4.4, 1.3], at: [8.02, 17.85], turn: 180 },
});
const v3 = (a) => `vec3(${a.map((v) => v.toFixed(4)).join(', ')})`;
// a way in the hall -> where it stands in the picture (60 degrees up and down)
const GLSL = `uniform sampler2D lhA, lhB; uniform vec3 lhEyeA, lhEyeB, lhOrigin; uniform vec4 lhTurn; uniform float lhMix;
vec3 lhWay(vec3 d) { return vec3(d.x * lhTurn.x + d.z * lhTurn.y, d.x * lhTurn.y - d.z * lhTurn.x, d.y); } vec3 lhSpot(vec3 p) { return lhOrigin + lhWay(p * lhTurn.z); }
vec2 lhUv(vec3 d) { return vec2(0.5 + atan(d.x, d.y) / 6.2831853, 0.5 + clamp(asin(clamp(d.z / max(length(d), 1e-5), -1.0, 1.0)) / 2.0943951, -0.499, 0.499)); }`;
const READ = `// enlarged without its points showing: a cubic read from four soft ones
vec3 lhSmooth(sampler2D t, vec2 at) { vec2 size = vec2(textureSize(t, 0)), q = at * size - 0.5, f = fract(q), i = q - f, w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w3 = f * f * f / 6.0, w2 = 1.0 - w0 - w1 - w3, g0 = w0 + w1, g1 = w2 + w3, a = (i - 0.5 + w1 / g0) / size, b = (i + 1.5 + w3 / g1) / size;
	return textureLod(t, a, 0.0).rgb * g0.x * g0.y + textureLod(t, vec2(b.x, a.y), 0.0).rgb * g1.x * g0.y + textureLod(t, vec2(a.x, b.y), 0.0).rgb * g0.x * g1.y + textureLod(t, b, 0.0).rgb * g1.x * g1.y; }
vec3 lhSeen(sampler2D t, vec3 d) { return lhSmooth(t, lhUv(d)); }`;
const PLAIN = 'vec3 lhOnce(sampler2D t, vec3 d) { return lhPlain > 0.5 ? textureLod(t, lhUv(d), 0.0).rgb : lhSeen(t, d); }'; // (a picture that has been blurred is smooth already: one look)

// The picture once more, as a lens that is focused near by would show it: worked out once, not in every picture. r: radius of the lens' disc, in turns; what is bright weighs more, so lamps stay discs.
function blurred(renderer, picture, r) {
  const { width, height } = picture.image, k = r * width > 6 ? 2 : 1, target = new THREE.WebGLRenderTarget(width / k, Math.round(height / k), { depthBuffer: false, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, generateMipmaps: false });
  const paint = quiet({ uniforms: { uFrom: { value: picture }, uSoft: { value: r } }, vertexShader: 'out vec2 vAt; void main() { vAt = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `precision highp float; uniform sampler2D uFrom; uniform float uSoft; in vec2 vAt; out vec4 o; void main() { float thin = 1.0 / max(cos((vAt.y - 0.5) * 2.0943951), 0.2), lod = max(0.0, log2(uSoft * ${width}.0 * 0.26)), all = 0.0; vec3 sum = vec3(0.0);
	for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + 0.5) / 56.0) * uSoft, a = 2.399963 * float(i); vec3 c = textureLod(uFrom, vAt + r * vec2(cos(a) * thin, sin(a) * 3.0), lod).rgb; float w = 1.0 + 5.0 * pow(max(c.r, max(c.g, c.b)), 6.0); sum += w * c; all += w; } o = vec4(sum / all, 1.0); }` });
  apart(renderer, (pass) => pass(paint, target)); paint.dispose(); return target;
}

export async function loadHall(ctx, places, { half = ctx.lowTier, picture = true, mirror = true } = {}) {
  const names = [places].flat(), { renderer, own, signal } = ctx; for (const name of names) if (!PLACES[name]) throw new Error(`The hall has no picture from "${name}".`);
  const [pictures, light] = await Promise.all([picture ? Promise.all(names.map((name) => loadPicture(`${FOLDER}${name}${half ? '-half' : ''}.webp`, { signal, own, sharp: 1 }))) : [], mirror ? loadPicture(`${FOLDER}${names[0]}-mirror.webp`, { signal, own, mips: false, sharp: 1 }) : null]); for (const t of [...pictures, light]) if (t) t.wrapS = THREE.RepeatWrapping;
  const first = PLACES[names[0]], where = ({ origin = [...first.at, 0], turn = first.turn, unit = 1 } = {}) => ({ origin: new THREE.Vector3(...origin), turn: new THREE.Vector4(Math.cos(turn * PI / 180), Math.sin(turn * PI / 180), 1 / unit, unit) });
  const uniforms = { lhA: { value: pictures[0] ?? null }, lhB: { value: pictures[1] ?? pictures[0] ?? null }, lhEyeA: { value: new THREE.Vector3(...first.eye) }, lhEyeB: { value: new THREE.Vector3(...(PLACES[names[1]] ?? first).eye) }, lhOrigin: { value: new THREE.Vector3() }, lhTurn: { value: new THREE.Vector4(1, 0, 1, 1) }, lhMix: { value: 0 } };
  const behind = [], show = (one) => { one.lhA.value = one.seen[one.a] ?? pictures[one.a] ?? null; one.lhB.value = one.seen[one.b] ?? pictures[one.b] ?? null; }; // (the backdrops made, each with its own blurred pictures)
  const stand = (options) => { const w = where(options); uniforms.lhOrigin.value.copy(w.origin); uniforms.lhTurn.value.copy(w.turn); };
  return { places: names, pictures, uniforms, stand,
    // between two of the places it was loaded with (a play that travels through the hall): a and b their numbers in the list, t from the one to the other
    between(a, b, t) { uniforms.lhA.value = pictures[a]; uniforms.lhB.value = pictures[b]; uniforms.lhEyeA.value.fromArray(PLACES[names[a]].eye); uniforms.lhEyeB.value.fromArray(PLACES[names[b]].eye); uniforms.lhMix.value = t; for (const one of behind) if (one.a !== a || one.b !== b) { one.a = a; one.b = b; show(one); } },
    // The hall behind. exposure: the play's film (its look, or a number): the picture then comes out of that film as it is; film: false for a play that keeps the old curve. blur: more of it, degrees across the lens' disc, or a list, one for each place (what is
    // focused at 0.5 m throws the hall about 1.5 degrees wide). light: 1 as the hall is. calm: 0 to 1, less colour. low: how much paler and darker the floor near by gets (0 to 1). last: drawn after everything solid,
    // so that nothing is worked out that is covered; only where no solid thing of the play leaves the depth unwritten.
    backdrop({ exposure = 1, blur = 0, light: much = 1, calm = 0, low = 0, film = true, last = false, ...place } = {}) {
      stand(place); const size = [0, 1, 2].map((i) => ROOM.high[i] - ROOM.low[i]), middle = [0, 1, 2].map((i) => (ROOM.high[i] + ROOM.low[i]) / 2), { origin, turn } = where(place), unit = turn.w, own_ = { lhA: { value: null }, lhB: { value: null }, lhPlain: { value: 0 }, lhLook: { value: new THREE.Vector4(much, calm, low, lookOf(numberOf(exposure)).exposure) } }, one = { lhA: own_.lhA, lhB: own_.lhB, a: 0, b: names.length > 1 ? 1 : 0, seen: [], targets: [], blur: -1 }; behind.push(one);
      const soften = (degrees) => { const each = pictures.map((_, i) => Math.max(0, [degrees].flat()[i] ?? [degrees].flat()[0])); if (`${each}` === `${one.each}`) return; one.each = each; one.blur = degrees; for (const t of one.targets) t.dispose(); const made = each.map((v, i) => (v > 0 ? blurred(renderer, pictures[i], v / 720) : null)); one.targets = made.filter(Boolean); one.seen = made.map((t) => t?.texture); own_.lhPlain.value = pictures.length && each.every((v) => v / 720 * pictures[0].image.width > 2.4) ? 1 : 0; show(one); }; soften(blur); own({ dispose() { for (const t of one.targets) t.dispose(); } });
      const paint = own(new THREE.ShaderMaterial({ name: 'light-hall', side: THREE.BackSide, depthWrite: false, toneMapped: film, uniforms: { ...uniforms, ...own_ }, vertexShader: 'varying vec3 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
        fragmentShader: `varying vec3 vAt; uniform vec4 lhLook; uniform float lhPlain; ${GLSL} ${READ} ${PLAIN} ${UNFILM} void main() { vec3 p = lhSpot(vAt), c = vec3(0.0), d = p - lhEyeA; if (lhMix < 0.999) c = (1.0 - lhMix) * lhOnce(lhA, d); if (lhMix > 0.001) c += lhMix * lhOnce(lhB, p - lhEyeB);
	c = mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), lhLook.y); c = mix(c, vec3(0.115, 0.13, 0.15) + 0.35 * c, lhLook.z * smoothstep(-0.10, -0.45, d.z / length(d))); c *= lhLook.x; gl_FragColor = vec4(${film ? 'unfilm(c) / lhLook.w' : 'c'}, 1.0);
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	}` })), mesh = new THREE.Mesh(own(new THREE.BoxGeometry(size[0] * unit, size[2] * unit, size[1] * unit)), paint); mesh.name = 'hall-behind'; mesh.renderOrder = last ? 10 : -10; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false;
      const put = ({ origin: o, turn: t }) => { const dx = middle[0] - o.x, dy = middle[1] - o.y; mesh.position.set((dx * t.x + dy * t.y) * unit, (middle[2] - o.z) * unit, (dx * t.y - dy * t.x) * unit); mesh.rotation.y = -Math.atan2(t.y, t.x); }; put({ origin, turn });
      return { mesh, material: paint, stand(to) { stand({ ...place, ...to }); put(where({ ...place, ...to })); }, // (stand: the game's 0, 0, 0 is somewhere else now)
        look: own_.lhLook.value, set light(v) { own_.lhLook.value.x = v; }, get light() { return own_.lhLook.value.x; }, set blur(v) { soften(v); }, get blur() { return one.blur; } }; // (another blur is worked out anew, about a millisecond a picture: not in every picture)
    },
    // What things mirror, as scene.environment: the hall with its lamps as bright as they are. calm: less colour (0.5: a green neighbour does not paint every piece of steel). lamps: panels of the machine's own,
    // [{ at: [x, y, z], size: [w, h], light }] in the game's directions, seen from 0, 0, 0: they give polished metal its long straight edges of light.
    mirror({ much = 1, calm = 0.4, lamps = [], soft = 0, turn = first.turn } = {}) {
      const { turn: t } = where({ turn }), room = new THREE.Scene(), shape = new THREE.SphereGeometry(20, 64, 32), paint = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uLight: { value: light }, lhTurn: { value: t }, uHow: { value: new THREE.Vector2(much, calm) } }, vertexShader: 'varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D uLight; uniform vec4 lhTurn; uniform vec2 uHow; varying vec3 vWay; void main() { vec3 q = normalize(vWay), d = vec3(q.x * lhTurn.x + q.z * lhTurn.y, q.x * lhTurn.y - q.z * lhTurn.x, q.y); vec2 a = vec2(0.5 + atan(d.x, d.y) / 6.2831853, clamp(0.5 + asin(clamp(d.z, -1.0, 1.0)) / 3.14159265, 0.004, 0.996));
	vec3 low = pow(textureLod(uLight, vec2(a.x, a.y * 0.5), 0.0).rgb, vec3(2.2)), high = pow(textureLod(uLight, vec2(a.x, 0.5 + a.y * 0.5), 0.0).rgb, vec3(2.2)) * 16.0, c = mix(low, high, smoothstep(0.55, 0.95, max(low.r, max(low.g, low.b)))); gl_FragColor = vec4(mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), uHow.y) * uHow.x, 1.0); }` });
      light.colorSpace = THREE.NoColorSpace; room.add(new THREE.Mesh(shape, paint)); const made = lamps.map(({ at, size, light: bright = 6 }) => { const one = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color: new THREE.Color(bright, bright, bright), side: THREE.DoubleSide })); one.position.set(...at); one.lookAt(0, 0, 0); room.add(one); return one; });
      const maker = new THREE.PMREMGenerator(renderer), target = own(maker.fromScene(room, soft, 0.1, 40)); maker.dispose(); shape.dispose(); paint.dispose(); for (const one of made) { one.geometry.dispose(); one.material.dispose(); } return target.texture;
    },
    // For a floor or a polished table of the play's own shader: what it mirrors at p in the direction d (both in the game's world), at its right place in the hall; blurred by the roughness. Take `uniforms` too.
    glsl: `${GLSL} vec3 hallMirror(vec3 p, vec3 d, float rough) { vec3 a = lhSpot(p), w = lhWay(d); w = mix(w, vec3(1e-4), step(abs(w), vec3(1e-4))); vec3 t = max((${v3(ROOM.low)} - a) / w, (${v3(ROOM.high)} - a) / w); vec3 q = a + w * min(t.x, min(t.y, t.z)) - lhEyeA; vec3 c = textureLod(lhA, lhUv(q), 1.0 + 7.0 * sqrt(clamp(rough, 0.0, 1.0))).rgb; return c * (1.0 + 5.0 * pow(max(c.r, max(c.g, c.b)), 6.0)); }`,
  };
}
