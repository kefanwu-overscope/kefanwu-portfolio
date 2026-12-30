// The picture the lamp's shadows are read from is drawn only when something that throws a shadow, or the lamp itself, has moved. frame.js puts this into the renderer for every play on a stage; a play need not
// know of it. What it compares, for everything visible that throws a shadow: where it stands (its whole matrix), its shape and how much of it is drawn, instances, bones, morphs, cutting planes, what its own depth
// material is given; and of every lamp where it stands, where it looks, how wide. Something it cannot see into (a depth material whose shader the play has changed itself, onBeforeShadow, a batched mesh) counts as
// always moving, so its shadow is drawn for every picture as before; `mesh.userData.still = true` says that it does stand still.
// A play may say `shadows: 'always'` (what create() returns), and `ctx.stage.shadows.moved()` asks for one more picture.
import { Material, Object3D } from 'three';

const PLAIN = Material.prototype.onBeforeCompile, QUIET = Object3D.prototype.onBeforeShadow;
class Kept { // numbers in a row, compared with those of last time
  constructor() { this.was = new Float64Array(1024); this.count = 0; this.at = 0; this.moved = false; }
  begin() { this.at = 0; this.moved = false; }
  put(v) { const i = this.at++; if (i >= this.was.length) { const more = new Float64Array(2 * this.was.length); more.set(this.was); this.was = more; } if (i >= this.count || this.was[i] !== v) { this.was[i] = v; this.moved = true; } }
  all(list, n = list.length) { for (let i = 0; i < n; i++) this.put(list[i]); }
  end() { if (this.at !== this.count) this.moved = true; this.count = this.at; return this.moved; }
}
// what a depth material of a play's own is given; false: one cannot know
function given(k, value) {
  if (value === null || value === undefined) { k.put(0); return true; } if (typeof value === 'number' || typeof value === 'boolean') { k.put(+value); return true; }
  if (value.isTexture) { k.put(value.id); k.put(value.version); return !value.isRenderTargetTexture && !value.isVideoTexture; } if (value.elements) { k.all(value.elements); return true; } if (value.isColor) { k.put(value.r); k.put(value.g); k.put(value.b); return true; }
  if (typeof value.x === 'number') { k.put(value.x); k.put(value.y); k.put(value.z ?? 0); k.put(value.w ?? 0); return true; } if (ArrayBuffer.isView(value)) { k.all(value); return true; } if (Array.isArray(value)) { let known = true; for (const one of value) known = given(k, one) && known; return known; } return false;
}
function skin(k, material) { // the material as far as its shadow shows it
  k.put(material.id); k.put(material.version); k.put(material.visible ? 1 : 0); k.put(material.side); k.put(material.shadowSide ?? -1); k.put(material.alphaTest); if (material.clipShadows && material.clippingPlanes) for (const plane of material.clippingPlanes) { k.put(plane.normal.x); k.put(plane.normal.y); k.put(plane.normal.z); k.put(plane.constant); }
}
function look(k, object, mask, state) {
  if (!object.visible) return; const { children } = object;
  if (object.castShadow && (object.isMesh || object.isLine || object.isPoints) && (object.layers.mask & mask)) {
    const { geometry: g, material: m, userData } = object; state.some = true; k.put(object.id); k.all(object.matrixWorld.elements, 15); k.put(g.id); const p = g.attributes.position; k.put(p?.version ?? p?.data?.version ?? 0); k.put(g.index?.version ?? -1); k.put(g.drawRange.start); k.put(g.drawRange.count);
    if (Array.isArray(m)) for (const one of m) skin(k, one); else if (m) skin(k, m);
    if (object.isInstancedMesh) { k.put(object.count); k.put(object.instanceMatrix.version); if (object.morphTexture) k.put(object.morphTexture.version); }
    if (object.morphTargetInfluences) k.all(object.morphTargetInfluences);
    if (object.isSkinnedMesh) for (const bone of object.skeleton.bones) k.all(bone.matrixWorld.elements, 15);
    if (!userData.still) {
      if (object.isBatchedMesh || object.onBeforeShadow !== QUIET) state.alive = true;
      for (const own of [object.customDepthMaterial, object.customDistanceMaterial]) if (own) { skin(k, own); if (own.isShaderMaterial) { for (const name in own.uniforms) if (!given(k, own.uniforms[name].value)) state.alive = true; } else if (own.onBeforeCompile !== PLAIN) state.alive = true; }
    }
  }
  for (let i = 0; i < children.length; i++) look(k, children[i], mask, state);
}

export function sparingShadows(renderer) {
  const map = renderer.shadowMap, draw = map.render, scenes = new WeakMap(), told = { drawn: 0, kept: 0 }; let always = false, asked = true;
  map.render = function (lights, scene, camera) {
    if (always || !map.enabled || !map.autoUpdate || !lights.length) { if (map.enabled && lights.length && (map.autoUpdate || map.needsUpdate)) told.drawn++; draw.call(map, lights, scene, camera); return; } // (a play that says itself when, as POOL SNIPER does, is not disturbed)
    let k = scenes.get(scene); if (!k) scenes.set(scene, k = new Kept()); const state = { alive: false, some: false }; k.begin(); k.put(map.type); k.put(camera.layers.mask);
    for (const light of lights) { const { shadow } = light, c = shadow.camera; k.put(light.id); k.all(light.matrixWorld.elements, 15); if (light.target) k.all(light.target.matrixWorld.elements, 15); k.put(shadow.map ? shadow.map.texture.id : -1); k.put(shadow.mapSize.x); k.put(shadow.mapSize.y); k.put(shadow.needsUpdate ? 1 : 0); k.put(shadow.normalBias);
      k.put(c.near); k.put(c.far); k.put(c.zoom); if (c.isOrthographicCamera) { k.put(c.left); k.put(c.right); k.put(c.top); k.put(c.bottom); } else { k.put(light.angle ?? 0); k.put(light.distance ?? 0); k.put(shadow.focus ?? 1); } }
    look(k, scene, camera.layers.mask, state); const moved = k.end(), empty = !state.some && !k.some && lights.every((light) => light.shadow.map); k.some = state.some; // (nothing that throws a shadow, now and last time: the empty picture stays right wherever the lamp goes)
    if ((empty || (!moved && !state.alive)) && !asked && !map.needsUpdate) { told.kept++; return; } asked = false; told.drawn++; draw.call(map, lights, scene, camera);
  };
  return { map, told, moved() { asked = true; }, get always() { return always; }, set always(value) { always = !!value; }, dispose() { if (renderer.shadowMap === map) map.render = draw; } };
}
