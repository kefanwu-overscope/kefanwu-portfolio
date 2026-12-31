// The light both guitar games share: the film, the room that lacquer, chrome and strings mirror, and what the light finds on the models' own finishes
// (never their shape or colour). The stage is guitar-stage.js, the wall behind it guitar-ground.js, the bench kit-bench.js. Why it looks so: guitar.md, "The light".
export const FILM = Object.freeze({ white: 1, warm: 0, contrast: 0.1, colour: 1.0 }); // (one for every mode of both games: three.js builds each material once for a film)
export const WARM = 0xfff7ec; // a stage lamp: only a little warm, or white lacquer turns cream

// A room of plain boxes, only ever seen as a reflection: dim walls, so that metal has something dark to show, and thin bright tubes, so that it has an edge of light.
// add(wide, high, deep, [x, y, z], colour, how bright, looks at): without the last it is seen from the inside
export function mirrorOf(ctx, build, soft = 0) {
  const { THREE, renderer } = ctx, room = new THREE.Scene(), made = [], add = (w, h, d, at, color, power = 1, look = null) => {
    const shape = new THREE.BoxGeometry(w, h, d), paint = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: look ? THREE.FrontSide : THREE.BackSide }), box = new THREE.Mesh(shape, paint);
    box.position.set(...at); if (look) box.lookAt(...look); room.add(box); made.push(shape, paint); return box;
  };
  build(add); const maker = new THREE.PMREMGenerator(renderer), target = ctx.own(maker.fromScene(room, soft, 0.1, 100, { size: ctx.touch ? 256 : 512 })); maker.dispose(); made.forEach((x) => x.dispose()); return target.texture;
}

// The model's finishes in this light. Metal takes the room by a strength of its own (`metal`), so that the room can be dim on wood and paint. Maple shows its grain.
// turn: the scene's environmentRotation, where the room is turned round them.
const figured = new WeakSet();
export function shine(materials, mirror, { metal = 1, turn = null } = {}) {
  for (const m of materials ?? []) {
    if (!m || m.isShaderMaterial) continue; if (m.metalness > 0.5) { m.envMap = mirror; m.envMapIntensity = metal; if (turn) m.envMapRotation = turn; m.needsUpdate = true; }
    if (/^Pale neck/.test(m.name) && !figured.has(m)) { figured.add(m); m.roughness = 0.34; const before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.onBeforeCompile = function (shader, renderer) { before?.call(this, shader, renderer); if (shader.fragmentShader.includes('timberGrain')) shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', '{ float fine = timberGrain(vTimberAt * vec3(.6, 1., 1.), 1.3, .55), broad = timberGrain(vTimberAt * vec3(.35, .5, .5) + 40., 2.2, .2); diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, .74) * (1.04 + vec3(.09, .13, .18) * fine + vec3(.07, .10, .14) * broad); } // (under a lamp instead of a room of light its yellow would come out too strong)\n#include <roughnessmap_fragment>'); }; m.customProgramCacheKey = () => `${key ? key() : ''}|figure`; m.needsUpdate = true; }
  }
}
