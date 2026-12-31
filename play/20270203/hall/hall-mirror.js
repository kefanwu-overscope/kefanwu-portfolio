// The floor's reflection: the light copies of the machines, the signs, tubes and screens drawn once more from below the floor into a
// small picture. The picture's steps of size (its mip chain) are what the floor smears it with; the opacity holds each thing's height.
import * as THREE from 'three';

export const MIRROR_LAYER = 1;
const FLIP_DOWN = new THREE.Matrix4().makeScale(1, -1, 1);

// The eye below the floor: mirrored in the plane y = 0, and turned over once more so that nothing is inside out. Its picture is upside down.
export function mirrorCamera(camera, out) {
  out.matrixWorld.multiplyMatrices(FLIP_DOWN, camera.matrixWorld).multiply(FLIP_DOWN); out.matrixWorldInverse.copy(out.matrixWorld).invert();
  out.projectionMatrix.copy(camera.projectionMatrix); out.projectionMatrixInverse.copy(camera.projectionMatrixInverse); return out;
}

export function createMirror({ shared }) {
  const eye = new THREE.PerspectiveCamera(); eye.matrixAutoUpdate = false; eye.matrixWorldAutoUpdate = false; eye.layers.set(MIRROR_LAYER);
  const clear = new THREE.Color(0, 0, 0), before = new THREE.Color(); let target = null;
  return {
    get target() { return target; },
    resize(width, height, share) {
      const w = Math.max(64, Math.round(width * share)), h = Math.max(64, Math.round(height * share)); shared.canvasSize.value.set(width, height);
      if (!share) { target?.dispose(); target = null; shared.mirror.value = null; return; }
      if (target && target.width === w && target.height === h) return;
      if (target) target.setSize(w, h); else target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: true, samples: 4 }); // a line of light thinner than one point of this picture else comes and goes from frame to frame, and the smear makes a broad band of that
      shared.mirror.value = target.texture; shared.mirrorSize.value.set(w, h);
    },
    draw(renderer, scene, camera) {
      if (!target) return; mirrorCamera(camera, eye); shared.mirrorLens.value = camera.projectionMatrix.elements[5] / 2;
      const held = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), background = scene.background; renderer.getClearColor(before);
      scene.background = null; renderer.setClearColor(clear, 0); renderer.setRenderTarget(target); shared.mirror.value = null; renderer.clear(); renderer.render(scene, eye);
      renderer.setRenderTarget(held); shared.mirror.value = target.texture; renderer.setClearColor(before, alpha); scene.background = background;
    },
    dispose() { target?.dispose(); target = null; shared.mirror.value = null; },
  };
}
