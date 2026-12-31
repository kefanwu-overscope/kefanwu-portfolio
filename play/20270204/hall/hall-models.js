// The projects' own published models in the hall: the site's files with the site's finishes, set where the export says. They come after
// the first picture; until then the light copy from the far file stands there. Their light: an ambient cube (what a small white ball at
// that place would get from six sides, from the export), the hall's own picture for what they mirror, and one lamp that goes with the visitor.
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../../studio-inspector-loader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { unpack } from './hall-files.js';
import { GLINT, MOST_GLINTS, glintsOf } from './hall-materials.js';
import { lampsFor } from './hall-manifest.js';
import { LAMPS } from './hall-lamps.js';

const SITE = new URL('../../../', import.meta.url);
// The ambient cube takes the place of the soft light that three.js would read from the surroundings (which do not know the lamps).
// `open`: how much of the hall a thing can mirror that stands inside a machine; the hall's picture is taken in the open. The less it sees, the
// more of that is its own grey neighbours, so the colour goes too.
const AMBIENT = /* glsl */`#include <lights_fragment_maps>
#if defined( STANDARD ) && defined( RE_IndirectDiffuse ) && defined( USE_ENVMAP )
  { radiance = hallPlaced( - vViewPosition, geometryViewDir, geometryNormal, material.roughness );
    #ifdef USE_CLEARCOAT
      clearcoatRadiance = hallPlaced( - vViewPosition, geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
    #endif
    vec3 way = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ); iblIrradiance = PI * hallLight( inverseTransformDirection( geometryNormal, viewMatrix ) );
    #ifdef INSIDE
      iblIrradiance *= 0.6; vec3 near = hallShine( way ); near *= 0.86 * mix( 0.4, 0.95, smoothstep( -0.2, 0.7, way.y ) ) / sqrt( 1.0 + 0.06 * dot( near, near ) );
      near *= mix( 1.0, 0.3 + 1.1 * smoothstep( -0.5, 0.6, sin( 5.0 * way.x + 1.0 ) * sin( 6.0 * way.y - 0.6 ) + 0.4 * sin( 7.0 * way.z ) ), metalnessFactor ); // bright metal sees the bars, tyres and gaps around it, not one even grey
      radiance = mix( near, 1.3 * mix( vec3( dot( radiance, vec3( 0.2126, 0.7152, 0.0722 ) ) ), radiance, 0.3 ), hallOpen );
    #elif defined( RACE_SHADE )
      iblIrradiance *= 0.75; radiance *= mix( 0.7, 0.34, smoothstep( 0.0, 0.7, way.y ) ); // the race car stands under its own sign and wing: the hall's picture, taken in the open, was a pale film on all that looks up
    #elif defined( GLINTS )
      vec3 round1 = hallShine( way ); iblIrradiance *= 0.55; radiance = 0.9 * radiance + 0.15 * round1 / sqrt( 1.0 + 0.06 * dot( round1, round1 ) ); // it mirrors the wall that is really beside it, and its lamps come below as glints: with all of the six sides' light in the mirror too, which has the lamps in it once more, the plane was pale all over
    #endif
  }
#endif`;
// three.js looks into the hall's picture as if everything stood in its middle; hallPlaced() asks where on the hall's walls and floor the ray from here ends
// (as skyWay() in hall-materials.js): the kit guitar by the wall mirrors the green of the pool zone, not the orange across the hall.
const LIGHT_HERE = /* glsl */`uniform vec3 hallAmbient[ 6 ], skyAt, skyLow, skyHigh; uniform float hallOpen;
vec3 hallLight( vec3 way ) { vec3 q = way * way; return q.x * ( way.x > 0.0 ? hallAmbient[ 0 ] : hallAmbient[ 1 ] ) + q.y * ( way.y > 0.0 ? hallAmbient[ 2 ] : hallAmbient[ 3 ] ) + q.z * ( way.z > 0.0 ? hallAmbient[ 4 ] : hallAmbient[ 5 ] ); }
vec3 hallShine( vec3 way ) { vec3 q = way * way; q *= q * q; q /= q.x + q.y + q.z; return hallLight( sign( way ) * sqrt( q ) ); }`, PLACED = /* glsl */`#include <envmap_physical_pars_fragment>
#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
  #ifdef BARE
    uniform samplerCube behind; uniform vec3 behindAt; uniform float behindSize;
  #endif
  vec3 hallPlaced( vec3 seen, vec3 view, vec3 normal, float rough ) {
    vec3 p = ( inverse( viewMatrix ) * vec4( seen, 1.0 ) ).xyz, r = inverseTransformDirection( normalize( mix( reflect( - view, normal ), normal, pow4( rough ) ) ), viewMatrix ); r += vec3( equal( r, vec3( 0.0 ) ) ) * 1e-4;
    vec3 a = ( skyHigh - p ) / r, b = ( skyLow - p ) / r, m = max( a, b ), to = p + r * max( 0.05, min( m.x, min( m.y, m.z ) ) );
    #ifdef BARE // the room without its machines
      return textureLod( behind, to - behindAt, max( 0.0, log2( max( 1.4 * rough * rough * behindSize, 1.0 ) ) ) ).rgb;
    #else
      return textureCubeUV( envMap, envMapRotation * normalize( to - skyAt ), rough ).rgb * envMapIntensity;
    #endif
  }
#endif`; // a skin mirrors less of the room at once than falls on it: the sides are told apart more sharply
// The Javelin is black print, and silver in the hall only by what it mirrors: the hall around it and, broad, as a dull skin does, the small
// lamps near it, which are not in the hall's picture. Its skin stays as the site has it.
const LAMPLIT = new Set(['javelin']), GLEAM = /* glsl */`#include <lights_fragment_end>
#ifdef INSIDE
  #define SHARE 1.6
  #define SHARP mix( 1.0, 0.7, metalnessFactor )
#else
  #define SHARE 1.25
  #define SHARP 1.0
#endif
  { vec3 at = ( inverse( viewMatrix ) * vec4( - vViewPosition, 1.0 ) ).xyz, n = inverseTransformDirection( geometryNormal, viewMatrix ), v = inverseTransformDirection( geometryViewDir, viewMatrix ); reflectedLight.directSpecular += SHARE * glints( at, n, v, max( 1e-3, dot( n, v ) ), hallLight( n ), SHARP * material.roughness, material.specularColor, 1.0, 0.0 ); }`;

// The hall's own versions of the heavy files keep their numbers on a net (tools/.../hall/web/slim.mjs): back into the units of the site's file,
// in which the site's finishes draw their grain.
function spread(root) {
  root.traverse(({ geometry }) => {
    const net = geometry?.userData.net; if (!net) return; delete geometry.userData.net;
    for (const [key, [step, ...low]] of Object.entries(net)) {
      const name = { POSITION: 'position', COLOR_0: 'color', TEXCOORD_0: 'uv' }[key] || key.toLowerCase(), from = geometry.attributes[name], wide = from.itemSize, to = new Float32Array(from.count * wide);
      for (let i = 0; i < from.count; i++) for (let c = 0; c < wide; c++) to[i * wide + c] = low[c] + step * from.getComponent(i, c);
      geometry.setAttribute(name, new THREE.BufferAttribute(to, wide));
    }
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  });
}

// The guitar's pickguard: on the site's room model an even red; here with the dark figure that the drawn hall gives it (tools/.../hall/finish.py),
// drawn from the place on the guitar. Lengths are the file's (2.8 to the metre).
const FIGURE = /* glsl */`float hallHash( vec3 p ) { p = fract( p * 0.3183 + vec3( 0.1, 0.23, 0.37 ) ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
float hallNoise( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); vec2 o = vec2( 0.0, 1.0 );
  return mix( mix( mix( hallHash( i ), hallHash( i + o.yxx ), f.x ), mix( hallHash( i + o.xyx ), hallHash( i + o.yyx ), f.x ), f.y ), mix( mix( hallHash( i + o.xxy ), hallHash( i + o.yxy ), f.x ), mix( hallHash( i + o.xyy ), hallHash( i + o.yyy ), f.x ), f.y ), f.z ); }
vec3 hallFigure( vec3 at ) { vec3 q = at * 58.0; float fine = length( fwidth( q ) ); q += 2.2 * vec3( hallNoise( q * 0.7 ), hallNoise( q * 0.7 + 7.0 ), hallNoise( q * 0.7 + 13.0 ) ); float k = 0.5 * hallNoise( q ) + 0.3 * hallNoise( q * 2.1 + 3.0 ) + 0.2 * hallNoise( q * 4.3 + 5.0 );
  k = mix( k, 0.52, smoothstep( 0.6, 1.8, fine ) ); // from afar an even red, no glitter
  return mix( mix( vec3( 0.10, 0.001, 0.004 ), vec3( 0.36, 0.006, 0.018 ), smoothstep( 0.3, 0.52, k ) ), vec3( 0.62, 0.05, 0.06 ), smoothstep( 0.52, 0.75, k ) ); }`;

// A clear sheet as the drawn hall has it: what it mirrors lies over what is behind it, as much as its angle asks for. (The site's finish fades the mirror
// image with the sheet, so that the kit guitar's guard was not there at all.)
const CLEAR_SHEET = (more) => /* glsl */`outgoingLight = radiance; diffuseColor.a = min( 1.0, 0.04 + 0.96 * pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 5.0 ) + ${more.toFixed(3)} );
#include <opaque_fragment>`;

export function dress(material, ambient, open = 1, lamps = null, room = null, bare = false) {
  if (material.transmission > 0) { material.transmission = 0; if (!material.transparent) { material.transparent = true; material.opacity = Math.min(material.opacity, 0.35); material.depthWrite = false; } } // three.js draws the whole hall once more for true glass
  if (!ambient || !room || !material.isMeshStandardMaterial) return;
  const figure = material.name === 'Red pearl pickguard', clear = /^clear acrylic/i.test(material.name) ? (/edge/i.test(material.name) ? 0.16 : 0.015) : 0, before = material.onBeforeCompile, key = Object.hasOwn(material, 'customProgramCacheKey') ? material.customProgramCacheKey.bind(material) : () => before.toString(), value = ambient.map((rgb) => new THREE.Vector3(...rgb));
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer); shader.uniforms.hallAmbient = { value }; shader.uniforms.hallOpen = { value: open }; for (const name of ['skyAt', 'skyLow', 'skyHigh', ...(bare ? ['behind', 'behindAt', 'behindSize'] : [])]) shader.uniforms[name] = room[name]; if (lamps) Object.assign(shader.uniforms, glintsOf(lamps));
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\n${bare ? '#define BARE\n' : ''}${LIGHT_HERE}${lamps ? `\n#define GLINTS ${MOST_GLINTS}\n#define LIVE\n${open < 1 ? '#define INSIDE\n' : ''}${GLINT}` : ''}`).replace('#include <envmap_physical_pars_fragment>', PLACED).replace('#include <lights_fragment_maps>', AMBIENT); if (lamps) shader.fragmentShader = shader.fragmentShader.replace('#include <lights_fragment_end>', GLEAM);
    if (clear) shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', CLEAR_SHEET(clear));
    if (figure) { shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFigure;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFigure = position;'); shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vFigure;\n${FIGURE}`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\ndiffuseColor.rgb = hallFigure( vFigure );'); }
  };
  material.customProgramCacheKey = () => `${key()}|hall${lamps ? ' lamps' : ''}${open < 1 ? ' inside' : ''}${bare ? ' bare' : ''}${figure ? ' figure' : ''}${clear ? ` clear ${clear}` : ''}`; material.needsUpdate = true;
}

export function createModelLoader({ signal, room, onBytes = () => {} }) {
  const loader = new GLTFLoader(); let tools = null, textures = null;
  const clean = new THREE.DataTexture(new Uint8Array([128, 128, 128, 128]), 1, 1); clean.needsUpdate = true; // in the hall the race car is on show: without the game's dust, scuffs and worn tyres
  const alive = () => { if (signal.aborted) throw new DOMException('The hall was left.', 'AbortError'); };
  const rest = () => new Promise((yes) => setTimeout(yes, 20)).then(alive); // the picture goes on between two pieces of work: in one go the car held it up for 0.1 s
  // The games' car without its driver: a file of the hall's own with the four shapes the game's file begins with (left half, middle, wheel, spokes).
  // The game has four more for the shadow, which the hall does not throw: they stay empty.
  async function car(model) {
    const [{ createRaceCar }, { createTextures }, buffer] = await Promise.all([import('../race-car-real.js'), import('../race-material.js'), fetchProjectBuffer(new URL(model.src, SITE).href, { signal })]); alive(); onBytes(model.src); if (!textures) { await rest(); textures ||= createTextures(); } await rest();
    const { scene } = await loader.parseAsync(unpack(buffer), ''); alive(); spread(scene); const parts = scene.children.map((node) => { const { attributes: a, index } = node.geometry; node.material.dispose(); return { scale: node.scale.x, position: a.position, normal: a.normal, uv: a.uv, kind: a._kind, index: index.array }; }), none = { scale: 1, position: { count: 0 }, index: [] };
    await rest(); const made = createRaceCar({ textures, shade: { far: [...parts, none, none, none, none] }, fine: false }); await made.ready; await rest();
    // In the game it is always in the picture; here it need not be drawn for somebody who looks away. Its parts are put in place by the shader, so one ball holds for all.
    made.root.traverse((o) => { if (o.isMesh) { for (const m of [o.material].flat()) if (m.userData.uniforms?.uNoise) { m.userData.uniforms.uNoise.value = clean; m.userData.uniforms.uDust.value = 0; } o.frustumCulled = true; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.6, 0), 2.6); } }); return { root: made.root, free: () => made.dispose() };
  }
  // -> { root, free }: root stands where it belongs, the picture side only shows it.
  return {
    async load(model) {
      let found; if (model.finish === 'race-car') found = await car(model);
      else {
        if (model.finish !== 'own') tools ||= import('../../../experience-exhibits.js?v=guard-20270120');
        const [buffer, exhibits] = await Promise.all([fetchProjectBuffer(new URL(model.src, SITE).href, { signal }), model.finish === 'own' ? null : tools]); alive(); onBytes(model.src);
        const { scene } = await loader.parseAsync(unpack(buffer), ''); alive(); spread(scene);
        if (model.hide) for (const o of scene.getObjectsByProperty('isMesh', true)) if (model.hide.includes(o.material.name)) { o.removeFromParent(); o.geometry.dispose(); o.material.dispose(); } // parts it has on the site and not in this machine
        if (exhibits) exhibits.prepareRoomExhibit(scene, model.finish); found = { root: scene, free: null };
      }
      const holder = new THREE.Group(); holder.add(found.root); holder.matrixAutoUpdate = false; if (model.matrix) holder.matrix.fromArray(model.matrix); holder.updateMatrixWorld(true);
      const materials = new Set(); holder.traverse((o) => { if (o.isMesh) for (const m of [o.material].flat()) materials.add(m); }); const lamps = (LAMPLIT.has(model.finish) || model.open < 1) && model.matrix ? lampsFor(LAMPS, model.matrix.slice(12, 15)) : null; for (const m of materials) dress(m, model.ambient, model.open, lamps, room, model.finish === 'education');
      return { root: holder, free() { found.free?.(); holder.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } } }); holder.removeFromParent(); } };
    },
    dispose() { clean.dispose(); textures?.dispose(); textures = null; },
  };
}
