// GROWTH SPURT: the hall round the table and its light, from the pictures all games share (light-hall.js): four along the table, and one from where one stands before
// the machine, for the start screen. They lie on a box of the hall's true size: so floor, walls and machines go by as they would.
// 2.7 of the play's units are a metre there. A point (x, y, z) of the play is (8.02 - x / 2.7, 17.85 + z / 2.7, 0.84 + y / 2.7) in the hall.
import * as THREE from 'three';
import { loadHall } from './light-hall.js';

const UNIT = 2.7, HOME = [8.02, 17.85, 0.84], ALONG = [17.7, 13.2, 8.8, 4.4], START = 4; // how far into the hall the four were taken; the start screen's own is the fifth
export const FLOOR = -HOME[2] * UNIT, ASSETS = 'assets/play/20270129/vine/';
// what all light falls on: white lacquer in the lamp is just white, and only lamps and glints are brighter
export const FILM = Object.freeze({ white: 1.45, contrast: 0.14, colour: 0.95 });
const mix = (a, b, u) => a + (b - a) * u, smooth = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };

// The panel of the wall this machine stands at is bare in the hall (the machine hides it there). Here it is painted as the hall's others are: blue above, a white line, a green field with the duct's own arrows in it.
// In the hall's metres, `along` it and `up`. Seen on the start screen only.
function wallPanel() {
  const long = 2.5, high = 1.9, shape = new THREE.PlaneGeometry(long * UNIT, high * UNIT).rotateY(Math.PI / 2), paint = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uShown: { value: 0 } }, vertexShader: 'varying vec2 vAt; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vAt = vec2(17.85 + p.z / 2.7, 0.84 + p.y / 2.7); gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform float uShown; varying vec2 vAt; void main() { float soft = 0.004 + 0.7 * length(fwidth(vAt)), up = vAt.y, arrow = fract((vAt.x - 0.62 * abs(up - 1.30)) / 0.46), ahead = smoothstep(0.0, soft * 2.2, arrow) * (1.0 - smoothstep(0.42, 0.42 + soft * 2.2, arrow)) * (1.0 - smoothstep(0.20, 0.20 + soft, abs(up - 1.30)));
      vec3 field = mix(vec3(0.075, 0.27, 0.055), vec3(0.13, 0.43, 0.075), ahead), c = mix(field, vec3(0.02, 0.15, 0.43), smoothstep(1.585, 1.585 + soft, up)); float line = smoothstep(1.578 - soft, 1.578, up) * (1.0 - smoothstep(1.600, 1.600 + soft, up)), glow = exp(-abs(up - 1.589) * 26.0); c = mix(c, vec3(1.1, 1.25, 1.3), line) + vec3(0.10, 0.16, 0.13) * glow * (1.0 - line);
      gl_FragColor = vec4(c * 1.35 * mix(0.75, 1.1, smoothstep(1.0, 2.6, up)), uShown);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` }), mesh = new THREE.Mesh(shape, paint);
  mesh.position.set((HOME[0] - 8.485) * UNIT, (1.0 + high / 2 - HOME[2]) * UNIT, (17.97 - HOME[1]) * UNIT); mesh.renderOrder = -9; mesh.name = 'vine-wall'; mesh.visible = false;
  return { mesh, show(v) { mesh.visible = v > 0.01; paint.uniforms.uShown.value = v; }, dispose() { shape.dispose(); paint.dispose(); } };
}

export async function createHall(ctx) {
  const hall = await loadHall(ctx, ['vine-1', 'vine-2', 'vine-3', 'vine-4', 'vine-start'], { half: true }), room = hall.backdrop({ origin: HOME, turn: 180, unit: UNIT, exposure: FILM, last: true }), panel = wallPanel(), group = new THREE.Group(); group.add(room.mesh, panel.mesh);
  // What lacquer, steel and film mirror: this hall, a little paler and darker than it is, and the table's own lights: a tube along the duct above it, a tall panel on the visitor's side, a narrow one behind him, a soft one ahead on his side, which the blue sheet shows. They are
  // what polished metal, wet looking film and the blue sheet show as bright, straight edges.
  const mirror = hall.mirror({ turn: 180, much: 0.75, calm: 0.35, lamps: [{ at: [0, 4, 0.4], size: [1.3, 8], light: 8 }, { at: [3.9, 1.3, 1.6], size: [0.8, 3.6], light: 9 }, { at: [-1.6, 1.6, 4], size: [0.4, 3], light: 7 }, { at: [2.3, 1.0, -3.3], size: [1.0, 5], light: 3.4 }] });
  // eye: how far the camera is along the table, ahead: 1 as it looks into the duct, -1 as it looks back out. Into the duct a picture from three metres further back stands behind: what is close by there would lie
  // across the wall and the floor in long streaks, from further back it is a room with things in it. From one picture to the next while it goes from the one's place to the other's; before the start (eye below -1.9) from the first to the start screen's own
  return { group, mirror, draw(eye, ahead = 1) {
    const f = smooth((-eye - 1.9) / 1.3), y = HOME[1] - eye / UNIT + 3 * smooth(0.5 + ahead); let k = 0; while (k < ALONG.length - 2 && y < ALONG[k + 1]) k++;
    if (f > 0) hall.between(START, 0, 1 - f); else hall.between(k, k + 1, smooth(((ALONG[k] - y) / (ALONG[k] - ALONG[k + 1]) - 0.28) / 0.44)); // (near a place its own picture alone: two at once show each machine twice)
    room.light = mix(1.06, 1.25, f); panel.show(f); // (the start screen lays its shade over it, so it is a quarter brighter than the hall is)
  }, dispose() { panel.dispose(); } };
}
