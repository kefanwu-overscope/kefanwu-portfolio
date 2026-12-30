// Pool Sniper: the balls. One instanced sphere and one shader of its own: stripes, numbers and the cue ball's red spots are worked out for every pixel from how the
// simulation has turned the ball, and what the ball mirrors (the other balls, the cloth, the rails, the lit sign, the hall) is really looked up along the mirrored ray.
import * as THREE from 'three';
import { BALL, TABLE } from './pool-physics.js';
import { BUILD, COLORS, MOST, SHADE } from './pool-table.js';

const R = BALL.radius, HX = TABLE.halfLength, HY = TABLE.halfWidth;
// 1 to 7 and 9 to 15 share their colours, as every set does. The 4 and the 12 are pink, as the sets made for television have them: the site has no purple.
export const TINTS = Object.freeze(['#f1ead8', '#e9b010', '#0b2873', '#c5190f', '#e0628a', '#dd5a0c', '#12852c', '#6e1a16', '#101010']);
export const tintOf = (id) => TINTS[id > 8 ? id - 8 : id];

function digits() { // 0 to 15 in a 4 x 4 sheet, black on white in the red channel
  const n = 128, c = document.createElement('canvas'); c.width = c.height = 4 * n; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 4 * n, 4 * n); g.fillStyle = '#000'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  for (let i = 1; i < 16; i++) { const x = (i % 4 + 0.5) * n, y = (Math.floor(i / 4) + 0.5) * n; g.font = `700 ${i > 9 ? 72 : 88}px Inter, "Helvetica Neue", Arial, sans-serif`; g.save(); g.translate(x, y); if (i > 9) g.scale(0.92, 1); g.fillText(String(i), 0, i > 9 ? 26 : 32); g.restore(); if (i === 6 || i === 9) g.fillRect(x - 20, y + 42, 40, 7); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}
const rgb = (hex) => new THREE.Color(hex), vec = (c) => `vec3(${c.toArray().map((v) => v.toFixed(5)).join(', ')})`;

export function makeBalls({ scene, own, uniforms, picture, light }) {
  const sheet = own(digits()), geometry = own(new THREE.SphereGeometry(R, ...(Math.min(innerWidth, innerHeight) < 600 ? [32, 20] : [44, 28]))), ids = new Float32Array(MOST).map((v, i) => i); geometry.setAttribute('aId', new THREE.InstancedBufferAttribute(ids, 1));
  const cloth = rgb(COLORS.cloth), rail = rgb(COLORS.rail), lamp = rgb(COLORS.lamp);
  const material = own(new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uSheet: { value: sheet }, uHall: { value: picture }, uTints: { value: Array.from({ length: MOST }, (unused, i) => rgb(tintOf(i))) }, uLight: { value: light }, uRing: { value: Array(MOST).fill(0) } },
    vertexShader: /* glsl */`attribute float aId; varying vec3 vPlace, vLocal; varying float vId;
      void main() { vLocal = position; vId = aId; vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0); vPlace = at.xyz; gl_Position = projectionMatrix * viewMatrix * at; }`,
    fragmentShader: /* glsl */`uniform sampler2D uSheet; uniform samplerCube uHall; uniform vec3 uTints[${MOST}]; uniform float uLight; varying vec3 vPlace, vLocal; varying float vId;
      ${SHADE}
      const vec3 CLOTH = ${vec(cloth)}, RAIL = ${vec(rail)}, LAMP = ${vec(lamp)}, IVORY = ${vec(rgb('#f0e8d4'))};
      float gSoft = 1.5; vec3 hall(vec3 d) { return textureLod(uHall, d, gSoft).rgb; } // (gSoft: as soft as one pixel sees of it; a ball mirrors the whole hall on a few pixels, and sharper than that its lights break up into scribbles)
      // what a lamp gives to a place there: brightness over distance squared, inside its shade
      float lampAt(int k, vec3 p, out vec3 way) { way = uLamps[k] - p; float d2 = dot(way, way); way /= sqrt(d2); return uLight / d2 * smoothstep(0.4085, 0.8, way.y) * lampFall(p.xz); }
      vec3 skin(int id, vec3 l, float px) { // the ball's own colours. l: where on it, px: how much of it one pixel covers
        if (id == 0) { vec3 a = abs(l); float r = length(a.x > a.y && a.x > a.z ? l.yz : a.y > a.z ? l.xz : l.xy); return mix(${vec(rgb('#b5180f'))}, IVORY, smoothstep(0.155 - px, 0.155 + px, max(a.x, max(a.y, a.z)) > 0.9 ? r : 1.0)); }
        vec3 c = uTints[id]; if (id > 8) c = mix(c, IVORY, smoothstep(0.54 - px, 0.54 + px, abs(l.z)));
        float r = length(l.yz); if (r < 0.5) { vec2 uv = vec2(l.x > 0.0 ? l.y : -l.y, l.z) / 0.37; vec3 disc = IVORY; if (max(abs(uv.x), abs(uv.y)) < 0.9) { vec2 cell = vec2(mod(float(id), 4.0), floor(float(id) / 4.0)); float ink = texture2D(uSheet, vec2((cell.x + 0.5 + uv.x * 0.5) / 4.0, 1.0 - (cell.y + 0.5 - uv.y * 0.5) / 4.0)).r; disc = mix(vec3(0.02), IVORY, ink); } c = mix(disc, c, smoothstep(0.37 - px, 0.37 + px, r)); }
        return c;
      }
      vec3 bed(vec3 p, float open) { vec3 w; float e = 0.0; vec4 s = ballShade(p, vec3(0.0, 1.0, 0.0)); for (int k = 0; k < 3; k++) e += lampAt(k, p, w) * max(0.0, w.y) * (k == 0 ? s.x : k == 1 ? s.y : s.z); return LAMP * (e / 3.1416 + 0.06 * s.w); }
      void main() {
        int id = int(vId + 0.5); vec3 c = uBalls[id].xyz, n = normalize(vPlace - c), v = normalize(cameraPosition - vPlace), l = normalize(vLocal); float px = clamp(length(fwidth(vLocal)) / BALL_R * 0.7, 0.002, 0.2);
        vec3 local = vec3(l.x, -l.z, l.y), own = skin(id, local, px);
        float inside = clamp(-(c.y - BALL_R) / 0.1, 0.0, 1.0); // down in a pocket
        // the lamps, softly: each is as wide as its bulb, so the edge of the light is soft too
        vec3 lit = vec3(0.0); for (int k = 0; k < 3; k++) { vec3 way; float e = lampAt(k, vPlace, way), a = dot(n, way), wrap = clamp((a + 0.07) / 1.07, 0.0, 1.0), clearWay = 1.0; for (int i = 0; i < ${MOST}; i++) { if (i == id || uBalls[i].w < 0.5) continue; vec3 o = uBalls[i].xyz - vPlace; if (dot(o, o) > 0.03) continue; float t = dot(o, way); if (t <= 0.0) continue; clearWay *= smoothstep(BALL_R - 0.004, BALL_R + 0.006, length(o - way * t)); } lit += LAMP * e * wrap * wrap * clearWay / 3.1416; }
        lit *= 1.0 - 0.9 * inside;
        float low = 0.5 - 0.5 * n.y, gap = clamp((vPlace.y) / (2.0 * BALL_R), 0.0, 1.0); vec3 under = bed(vec3(c.x + n.x * 0.045, 0.0, c.z + n.z * 0.045), 1.0) * CLOTH * 1.7 * low * smoothstep(0.0, 0.35, gap) * (1.0 - inside);
        float near = 1.0; for (int i = 0; i < ${MOST}; i++) { if (i == id || uBalls[i].w < 0.5) continue; vec3 o = uBalls[i].xyz - vPlace; float d2 = dot(o, o); if (d2 < 0.02) near *= 1.0 - 0.7 * clamp(dot(n, o) / sqrt(d2), 0.0, 1.0) * BALL_R * BALL_R / d2; }
        vec3 sum = own * (lit + under * near + vec3(0.031, 0.033, 0.036) * (0.35 + 0.65 * n.y * 0.5 + 0.325) * near * (1.0 - 0.8 * inside));
        // the mirror: polished resin
        vec3 r = reflect(-v, n), seen = vec3(0.0), rx = dFdx(r), ry = dFdy(r); gSoft = clamp(0.5 * log2(max(dot(rx, rx), dot(ry, ry)) + 1e-12) + log2(float(textureSize(uHall, 0).x) * 0.6366) + 0.6, 1.5, 7.0); float far = 1e5; int other = -1; for (int i = 0; i < ${MOST}; i++) { if (i == id || uBalls[i].w < 0.5) continue; vec3 o = vPlace - uBalls[i].xyz; float b = dot(o, r), q = b * b - dot(o, o) + BALL_R * BALL_R; if (q <= 0.0) continue; float t = -b - sqrt(q); if (t > 0.0 && t < far) { far = t; other = i; } }
        if (other >= 0) { vec3 p = vPlace + r * far, m = normalize(p - uBalls[other].xyz), way; float e = 0.0; for (int k = 0; k < 3; k++) e += lampAt(k, p, way) * max(0.0, dot(m, way)); seen = (other > 8 ? mix(uTints[other], IVORY, 0.45) : uTints[other]) * LAMP * (e / 3.1416 + 0.07); }
        else if (r.y < -0.001) { float t = -vPlace.y / r.y; vec3 p = vPlace + r * t; vec2 over = abs(p.xz) - vec2(${(HX + 0.0508).toFixed(4)}, ${(HY + 0.0508).toFixed(4)}); if (vPlace.y < 0.0) seen = vec3(0.004); else if (max(over.x, over.y) < 0.0) seen = CLOTH * bed(p, 1.0); else if (max(over.x, over.y) < 0.14) seen = RAIL * 0.6; else seen = hall(r) * 0.5; }
        else { // the cushions and the wood stand 4 cm high around: a blue and a dark line; above them the hall and the lit underside of the sign
          vec2 wall = (sign(r.xz) * vec2(${HX.toFixed(4)}, ${HY.toFixed(4)}) - vPlace.xz) / r.xz; float t = min(wall.x, wall.y), h = vPlace.y + r.y * t; seen = h < 0.041 ? CLOTH * 0.55 : hall(r);
          vec2 q = abs(vPlace.xz + r.xz * (${BUILD.sign.low.toFixed(3)} - vPlace.y) / max(r.y, 1e-4)) - vec2(${BUILD.sign.half.toFixed(3)}, ${BUILD.sign.deep.toFixed(3)}); seen = mix(seen, LAMP * 11.0, 1.0 - smoothstep(-0.02, 0.02, max(q.x, q.y))); }
        float grazing = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 5.0), f = 0.045 + 0.62 * grazing; sum = sum * (1.0 - f) + seen * f * (1.0 - inside);
        sum.g += 0.85 * smoothstep(0.25, -0.45, n.y) * max(0.0, min(sum.r, sum.b) + 0.2 * max(0.0, sum.b - sum.r) - sum.g); // (blue cloth under a pink or red ball would make violet)
        gl_FragColor = vec4(sum, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  const mesh = new THREE.InstancedMesh(geometry, material, MOST); mesh.frustumCulled = false; mesh.name = 'balls'; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(mesh);
  // how each ball lies in its first picture: with its number up toward the visitor, each a little otherwise
  const home = Array.from({ length: MOST }, (unused, i) => { const a = i * 2.399, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), 0.72 + 0.3 * Math.sin(a * 3)); return new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI + 0.55 * Math.sin(a * 5)).multiply(q); });
  const at = new THREE.Matrix4(), place = new THREE.Vector3(), turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0, 0, 0);
  return {
    mesh, material,
    // x, y, z on the table; q as the simulation has it; show: false takes the ball out of the picture and out of the shadows and mirrors
    set(id, x, y, z, q, show = true) { const w = uniforms.uBalls.value[id]; if (!show) { at.compose(none, home[0], none); mesh.setMatrixAt(id, at); w.set(0, -9, 0, 0); return; } place.set(x, z, -y); if (q) turn.set(q[0], q[2], -q[1], q[3]).multiply(home[id]); at.compose(place, turn, one); mesh.setMatrixAt(id, at); w.set(x, z, -y, 1); },
    done() { mesh.instanceMatrix.needsUpdate = true; },
  };
}
