// The hall as its own surroundings: six small pictures from one point, for everything that mirrors. Taken on the visitor's device from
// the hall that is there (nothing on the wire), again when a zone with its light has come in, then one side a frame so that nobody feels it,
// and the new picture takes the place of the old one within FADE seconds: a gloss that changes from one frame to the next is seen.
import * as THREE from 'three';

const FADE = 0.5;
const SAMPLES = 4; // three.js gives a cube no smooth edges: without them a slanting line on a wall lay in the floor as a flight of steps
export const SIDES = [[1, 0, 0, 0, 1, 0], [-1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [0, -1, 0, 0, 0, 1], [0, 0, 1, 0, 1, 0], [0, 0, -1, 0, 1, 0]]; // direction and up of the six sides as a cube texture has them, the one to the right first (as in three.js' CubeCamera)

// slot: 'sky' for everything that mirrors, or 'behind': what stands behind the mirrored things in the floor's picture.
export function createSky({ shared }, slot = 'sky', { softSize = 0 } = {}) {
  let cube = null, next = null, side = -1, soft = null, softOf = null, maker = null, busy = false, gone = false; const at = new THREE.Vector3(), blank = shared.sky.value, eye = new THREE.PerspectiveCamera(-90, 1, 0.08, 40), to = new THREE.Vector3(); 
  const picture = (size) => new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const oneSize = (own) => { const set = own._setSize; if (softSize && set) own._setSize = () => set.call(own, softSize); return own; };
  // one side, drawn with smooth edges, is laid into the cube point by point
  let draft = null; const lay = new THREE.ShaderMaterial({ name: 'hall-side', uniforms: { from: { value: null } }, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform sampler2D from; void main() { gl_FragColor = texelFetch( from, ivec2( gl_FragCoord.xy ), 0 ); }', depthTest: false, depthWrite: false, toneMapped: false }), all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const over = new THREE.Mesh(all, lay); over.frustumCulled = false;
  const was = shared[`${slot}Was`], mix = shared[`${slot}Mix`], end = () => { was.value = blank; mix.value = 1; }; // the old picture is the next one's canvas: it must be free before that begins
  return {
    at, get fading() { return mix.value < 1; }, fade(seconds) { if (mix.value >= 1) return false; mix.value = Math.min(1, mix.value + seconds / FADE); if (mix.value >= 1) end(); return true; },
    get busy() { return side >= 0; },
    begin({ size = 256, point = null } = {}) { end(); if (point) at.copy(point); if (next && next.width !== size) { next.dispose(); next = null; } next ||= picture(size); if (draft && draft.width !== size) { draft.dispose(); draft = null; } draft ||= new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, samples: SAMPLES }); lay.uniforms.from.value = draft.texture; side = 0; },
    // One side; true when the new picture is in use. softly: let the old one go slowly, with fade().
    step(renderer, scene, softly = false) {
      if (side < 0) return false; const [x, y, z, a, b, c] = SIDES[side], before = renderer.getRenderTarget(), seen = shared.sky.value, on = shared.skyOn.value;
      eye.position.copy(at); eye.up.set(a, b, c); eye.lookAt(to.set(x, y, z).add(at)); eye.updateMatrixWorld(); next.texture.generateMipmaps = side === 5;
      if (side === 0) { shared.sky.value = blank; } shared.skyOn.value = 0; shared.sky.value = blank; renderer.setRenderTarget(draft); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(next, side); renderer.render(over, eye); renderer.setRenderTarget(before); shared.sky.value = seen; shared.skyOn.value = on;
      if (++side < 6) return false; side = -1; const old = cube; cube = next; next = old; if (softly && old) { was.value = old.texture; shared[`${slot}WasAt`].value.copy(shared[`${slot}At`].value); mix.value = 0; } shared[slot].value = cube.texture; shared[`${slot}At`].value.copy(at); shared[`${slot}Size`].value = cube.width; if (slot === 'sky') shared.skyOn.value = 1; return true;
    },
    // The soft version that three.js' own materials (the projects' published models) look things up in; made when first asked for.
    // Its maker is kept, and prepare() has the card build the maker's two shaders beforehand, which else holds up a frame for half a second.
    // For that it reaches into three.js 0.185.0; should these names go one day, soft() builds them when it is first asked.
    // softSize: the soft version keeps this one size whatever the cube's. three.js builds the maker's shaders and those of every published model anew
    // for another size, and the page then waited for the card: 0.33 to 0.42 s in one frame when the level changed near such a model, longer under load.
    // And while they are still being built nobody waits for them: the old soft version stays, or none, and the next cube brings the new one.
    soft(renderer) {
      if (!cube) return null; if (busy) return soft?.texture ?? null; if (softOf !== cube.texture || !soft) { maker ||= oneSize(new THREE.PMREMGenerator(renderer)); const made = maker.fromCubemap(cube.texture); soft?.dispose(); soft = made; softOf = cube.texture; } return soft.texture;
    },
    async prepare(renderer, ready) {
      if (maker || !cube) return; const own = maker = oneSize(new THREE.PMREMGenerator(renderer)); if (!own._setSize || !own._allocateTargets) return;
      own._setSize(cube.width); own._allocateTargets().dispose(); own.compileCubemapShader(); const both = new THREE.Group(), shape = own._lodMeshes?.[0]?.geometry || new THREE.PlaneGeometry(); for (const material of [own._cubemapMaterial, own._ggxMaterial]) if (material) both.add(new THREE.Mesh(shape, material));
      busy = true; try { await ready(both); } finally { busy = false; } if (gone) own.dispose();
    },
    dispose() { end(); cube?.dispose(); next?.dispose(); draft?.dispose(); lay.dispose(); all.dispose(); soft?.dispose(); gone = true; if (!busy) maker?.dispose(); cube = next = draft = soft = softOf = maker = null; side = -1; if (slot === 'sky') shared.skyOn.value = 0; shared[slot].value = blank; },
  };
}
