// What the seat's two machines share (project-model-tour-plasma-cutter-20261224.js, project-model-tour-sheet-bender-20261224.js): their
// finishes as the page makes them, and the few lines that give a loaded file's patterns their places in millimetres.
export const number = (v) => { const s = String(Number(v.toPrecision(9))); return /[.e]/.test(s) ? s : `${s}.0`; };
// A loaded file holds whole numbers, `step` millimetres each, and no surface coordinates: a pattern takes its place from the point
// itself, on the two axes its face looks along least.
// `behind`: a part under or on a flat sheet goes white as the sheet does at the same place of the picture: not by its own distance from the
// fade's focus (a point of the sheet), but by that of the point where the line of sight through it meets the sheet's plane. So nothing seen
// through a hole or past an edge is whiter than the sheet beside it, and nothing stands alone past where the sheet is white. And white
// downward, from `behind[0]` to `behind[1]` mm under the file's own z 0 (a table's legs).
export const fileShader = ({ step, behind = null }) => {
  const own = ['vSeatAt = uv;', `{ vec3 fileAt = (position - 32768.0) * ${number(step)}, fileWay = abs(normal); vSeatAt = fileWay.z >= max(fileWay.x, fileWay.y) ? fileAt.xy : fileWay.y >= fileWay.x ? fileAt.xz : fileAt.yz; }`];
  if (!behind) return Object.freeze({ key: `seat-kit-1-${number(step)}`, uniforms: {}, vertexHead: '', vertex: [own] });
  return Object.freeze({
    key: `seat-kit-1-${number(step)}-behind-${behind.map(number).join('-')}`, uniforms: {}, fade: true,
    vertexHead: 'varying vec4 vSeatPlace;', vertex: [own, ['#include <project_vertex>', `#include <project_vertex>\n\tvSeatPlace = vec4((modelMatrix * vec4(transformed, 1.0)).xyz, (32768.0 - position.z) * ${number(step)});`]],
    fragmentHead: 'uniform vec3 uTourFocus;\nuniform vec2 uTourRange;\nuniform float uTourPresence;\nvarying vec4 vSeatPlace;',
    fragment: [['#include <dithering_fragment>', `#include <dithering_fragment>
	vec3 seatRay = vSeatPlace.xyz - cameraPosition;
	float seatAway = seatRay.y < -1e-5 ? smoothstep(uTourRange.x, uTourRange.y, distance(cameraPosition + seatRay * ((uTourFocus.y - cameraPosition.y) / seatRay.y), uTourFocus)) : 1.0;
	seatAway = max(seatAway, smoothstep(${number(behind[0])}, ${number(behind[1])}, vSeatPlace.w));
	gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0), max(seatAway, 1.0 - uTourPresence));`]],
  });
};
const linear = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
export async function slotFinishes({ THREE, slots }) {
  const { installSeatFinish } = await import('./studio-finishes-seat-20261224.js'), made = new Map();
  return {
    get(name) {
      const own = slots[name];
      if (!own) return null;
      if (!made.has(name)) {
        const material = new THREE.MeshPhysicalMaterial({ name, color: new THREE.Color().setRGB(...linear(own.color)), metalness: own.metalness, roughness: own.roughness, clearcoat: own.clearcoat ?? 0, clearcoatRoughness: own.clearcoatRoughness ?? 0.3 });
        installSeatFinish(material, own); made.set(name, material);
      }
      return made.get(name);
    },
    dispose() { for (const material of made.values()) material.dispose(); made.clear(); },
  };
}
