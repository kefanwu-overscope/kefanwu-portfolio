// Pool Sniper, the snooker table: the balls. One instanced sphere and one shader: plain polished resin in the snooker colours, lit by the lamp's own rectangle, and what a ball mirrors (the twelve panels, the
// other balls, the cloth, the cushions, the dark theatre) is really looked up along the mirrored ray. The cue ball may carry its small red dots, so that one sees it spin.
import * as THREE from 'three';
import { LAMP, LIGHT, MOST } from './snooker-light.js';
import { COLORS } from './snooker-table.js';

const f = (v) => Number(v).toFixed(5), vec = (c) => `vec3(${c.map(f).join(', ')})`;
export const TINTS = Object.freeze({ white: '#f3ecdc', red: '#b00d0c', yellow: '#f2b705', green: '#036b3a', brown: '#6d3010', blue: '#0b46b4', pink: '#f07f92', black: '#0b0b0c' });
// 0 the cue ball, 1 to 15 the reds, then the colours by what they are worth (the numbers of snooker-table-data.js)
export const tintOf = (id) => TINTS[id === 0 ? 'white' : id < 16 ? 'red' : ['yellow', 'green', 'brown', 'blue', 'pink', 'black'][id - 16]];

// theatre: a cube picture of what stands round the table; small: a phone; dots: red dots on the cue ball
export function makeSnookerBalls({ scene, own, uniforms, shape, theatre = null, small = false, dots = true }) {
  const R = shape.BALL.radius, HX = shape.TABLE.halfLength, HY = shape.TABLE.halfWidth, geometry = own(new THREE.SphereGeometry(R, ...(small ? [26, 16] : [34, 22]))); geometry.setAttribute('aId', new THREE.InstancedBufferAttribute(new Float32Array(MOST).map((v, i) => i), 1));
  const uTheatre = { value: theatre }, uDots = { value: dots ? 1 : 0 }, material = own(new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uTheatre, uDots, uTints: { value: Array.from({ length: MOST }, (unused, i) => new THREE.Color(tintOf(i))) } }, dithering: true,
    vertexShader: /* glsl */`attribute float aId; varying vec3 vPlace, vLocal; varying float vId;
      void main() { vLocal = position; vId = aId; vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0); vPlace = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }`,
    fragmentShader: /* glsl */`#include <common>
      #include <dithering_pars_fragment>
      uniform samplerCube uTheatre; uniform float uDots; uniform vec3 uTints[${MOST}]; varying vec3 vPlace, vLocal; varying float vId;
      ${LIGHT(R)}
      const vec3 CLOTH = ${vec(COLORS.cloth)}, WOOD = ${vec(COLORS.wood)}; const float SHINE = ${f(LAMP.radiance)}; const vec2 BED = vec2(${f(HX)}, ${f(HY)});
      vec3 bedLight(vec3 p, int own) { return LAMP_C * lampUp(p) * ballsLeave(p, vec3(0.0, 1.0, 0.0), own).x * SHINE; }
      void main() {
        int id = int(vId + 0.5); vec3 c = uBalls[id].xyz, n = normalize(vPlace - c), v = normalize(cameraPosition - vPlace), l = normalize(vLocal), own = uTints[id]; float px = clamp(length(fwidth(vLocal)) / BALL_R * 0.7, 0.002, 0.2), inside = clamp(-(c.y - BALL_R) / 0.09, 0.0, 1.0); // (inside: down in a pocket)
        if (id == 0) { vec3 a = abs(l); float r = length(a.x > a.y && a.x > a.z ? l.yz : a.y > a.z ? l.xz : l.xy); own = mix(own, vec3(0.50, 0.012, 0.012), uDots * (1.0 - smoothstep(0.115 - px, 0.115 + px, r)) * step(0.9, max(a.x, max(a.y, a.z)))); }
        vec2 left = ballsLeave(vPlace, n, id); float over = lampOn(lampWay(vPlace), n);
        // what comes up from the cloth, dimmed where the ball itself stands in its light
        float low = 0.5 - 0.5 * n.y, gap = clamp(vPlace.y / BALL_R, 0.0, 2.0); vec3 up = CLOTH * bedLight(vec3(c.x + n.x * 0.05, 0.0, c.z + n.z * 0.05), -1) * low * smoothstep(0.0, 1.1, gap);
        vec3 sum = own * (LAMP_C * over * left.x * SHINE + up * 1.25 * left.y + vec3(0.010, 0.012, 0.016) * left.y) * (1.0 - 0.85 * inside);
        // the mirror
        vec3 r = reflect(-v, n), seen = vec3(0.0); float far = 1e5, dull = length(fwidth(r)); int other = -1; for (int i = 0; i < ${MOST}; i++) { if (i == id || uBalls[i].w < 0.5) continue; vec3 o = vPlace - uBalls[i].xyz; float b = dot(o, r), q = b * b - dot(o, o) + BALL_R * BALL_R; if (q <= 0.0) continue; float t = -b - sqrt(q); if (t > 0.0 && t < far) { far = t; other = i; } }
        if (other >= 0) { vec3 p = vPlace + r * far, m = normalize(p - uBalls[other].xyz); seen = uTints[other] * (LAMP_C * lampOn(lampWay(p), m) * SHINE + CLOTH * (0.5 - 0.5 * m.y)); }
        else if (r.y < -0.001) { vec3 p = vPlace - r * vPlace.y / r.y; vec2 past = abs(p.xz) - BED; float t = max(past.x, past.y); if (vPlace.y < 0.0) seen = vec3(0.002); else if (t < 0.04) seen = CLOTH * bedLight(p, id); else if (t < 0.18) seen = WOOD * 0.4; else seen = vec3(0.012); }
        else { vec2 wall = (sign(r.xz) * BED - vPlace.xz) / (r.xz + sign(r.xz) * 1e-5); float h = vPlace.y + r.y * min(wall.x, wall.y); seen = h < 0.040 ? CLOTH * 0.55 : h < 0.05 ? WOOD * 0.5 : textureLod(uTheatre, r, clamp(log2(dull * 128.0 + 1.0) + 0.5, 0.5, 6.0)).rgb; seen += LAMP_C * lampSeen(vPlace, r, 0.012 + 0.8 * dull * (LAMP_Y - vPlace.y)); }
        float edge = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0), much = 0.046 + 0.72 * edge; sum = sum * (1.0 - much) + seen * much * (1.0 - inside) * mix(1.0, left.y, 0.4);
        gl_FragColor = vec4(sum, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <dithering_fragment>
      }` }));
  const mesh = new THREE.InstancedMesh(geometry, material, MOST); mesh.frustumCulled = false; mesh.name = 'balls'; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
  const at = new THREE.Matrix4(), place = new THREE.Vector3(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0), home = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.5, 0.3, 0.62));
  for (let i = 0; i < MOST; i++) mesh.setMatrixAt(i, at.compose(none, home, none));
  return {
    mesh, material, set theatre(t) { uTheatre.value = t; }, set dots(v) { uDots.value = v ? 1 : 0; },
    // x, y, z on the table; q as the simulation has it; show: false takes the ball out of the picture and out of the shadows and mirrors
    set(id, x, y, z, q, show = true) { const w = uniforms.uBalls.value[id]; if (!show) { mesh.setMatrixAt(id, at.compose(none, home, none)); w.set(0, -9, 0, 0); return; } place.set(x, z, -y); if (q) turn.set(q[0], q[2], -q[1], q[3]).multiply(home); else turn.copy(home); mesh.setMatrixAt(id, at.compose(place, turn, one)); w.set(x, z, -y, 1); },
    done() { mesh.instanceMatrix.needsUpdate = true; },
  };
}
