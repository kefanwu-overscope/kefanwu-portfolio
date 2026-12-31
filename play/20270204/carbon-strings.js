// BEAT THE CURE: the threads that tacky resin draws. While it is thin there are none; when it turns they hang between the bristles and what the brush has touched, stretch, grow thin and part, one end falling back, the other hanging from the brush for a moment. They lie in
// no rule: only the picture reads them. How long they get follows the resin's age, its colour is the resin's own.
import * as THREE from 'three';

const N = 24, M = 11, HALFWAY = 5, ease = (u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); }, mix = (a, b, u) => a + (b - a) * u;
const HALF = 0.046, EVERY = 0.03, LONG = Object.freeze({ trail: 0.075, lift: 0.2 }), THICK = 0.005, GOES = 0.5, RIM = Object.freeze({ r: 0.0705, y: 0.0815 }); // m: half the brush's width; one thread for so much way under the brush; how far one is drawn before it parts, behind the brush and when it is lifted; how thick at its ends (thicker than it would be: on a phone the seat is a hand wide); s: how long the ends of a parted one are seen; m: the cup's rim, which a thread out of the cup lies on

export function makeStrings({ own, scene, uniforms }) {
  const g = own(new THREE.BufferGeometry()), at = new THREE.BufferAttribute(new Float32Array(3 * 2 * N * (M + 1)), 3), run = new THREE.BufferAttribute(new Float32Array(2 * 2 * N * (M + 1)), 2), index = [];
  for (let n = 0; n < N; n++) for (let i = 0; i < M; i++) { const k = 2 * (n * (M + 1) + i); index.push(k, k + 1, k + 3, k, k + 3, k + 2); }
  for (let n = 0; n < N; n++) for (let i = 0; i <= M; i++) for (const s of [0, 1]) run.setXY(2 * (n * (M + 1) + i) + s, i / M, s ? 1 : -1);
  g.setAttribute('position', at); g.setAttribute('run', run); g.setIndex(index); at.setUsage(THREE.DynamicDrawUsage);
  // round and clear: dark at its edges, the resin's amber within, one bright line where the lamps stand in it
  const material = own(new THREE.ShaderMaterial({ uniforms: { uResin: uniforms.uResin, uHard: uniforms.uHard }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 run; varying vec2 vRun; void main() { vRun = run; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 uResin; uniform float uHard; varying vec2 vRun; void main() { float a = abs(vRun.y), soft = max(fwidth(vRun.y), 0.02), body = 1.0 - smoothstep(1.0 - soft, 1.0, a); vec3 c = uResin * mix(1.2, 0.5, a * a) + vec3(1.0, 0.86, 0.55) * (0.55 - 0.45 * uHard) * (1.0 - smoothstep(0.05, 0.3, abs(vRun.y + 0.3))) * (1.0 - smoothstep(0.3, 0.9, soft));
      gl_FragColor = vec4(c, 0.92 * body);
      #include <colorspace_fragment>
    }` }));
  const mesh = new THREE.Mesh(g, material); mesh.name = 'threads of resin'; mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.visible = false; scene.add(mesh);
  const threads = Array.from({ length: N }, () => ({ on: false, foot: new THREE.Vector3(), x: 0, up: 0, far: 0, parts: 0, thick: 1, falls: 0, sags: 0, cup: false, high: new THREE.Vector3(), low: new THREE.Vector3() })), tip = new THREE.Vector3(), eye = new THREE.Vector3(), side = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), last = new THREE.Vector3(), mid = new THREE.Vector3(), knee = new THREE.Vector3(), rim = new THREE.Vector3();
  let seed = 5, gone = 0, touched = false, dipped = false; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spin = (brush, foot, x, far) => { const t = threads.find((one) => !one.on); if (!t) return; t.on = true; t.cup = Boolean(foot); t.sags = foot ? 0.1 : 0.7; t.x = x; t.up = 0.007 + 0.015 * chance(); t.far = far * (0.55 + 0.45 * chance()); t.parts = 0; t.thick = 0.6 + 0.6 * chance(); if (foot) t.foot.copy(foot); else t.foot.set(x * HALF, 0.001, (chance() - 0.5) * 0.008).applyMatrix4(brush.matrixWorld); };
  return {
    mesh, threads,
    clear() { for (const t of threads) t.on = false; mesh.visible = false; touched = dipped = false; gone = 0; },
    // brush: the drawn brush; touches: it is on the work now; dips: it is in the cup; cup: where the resin stands in it; age: of the resin, 0 to 1; pixel: metres a picture's dot covers at a metre's distance; quiet: nobody plays
    move({ brush, cup, touches, dips, age, tackyAt, dt, camera, pixel, quiet }) {
      const pulls = quiet ? 0 : ease((age - tackyAt + 0.03) / 0.16) * (1 - 0.55 * ease((age - 0.86) / 0.14)); brush.updateMatrixWorld(); tip.set(0, 0.001, 0).applyMatrix4(brush.matrixWorld);
      if (pulls > 0.02 && dt > 0) {
        if (touches) { if (touched) { gone += tip.distanceTo(last); while (gone > EVERY) { gone -= EVERY; spin(brush, null, chance() * 2 - 1, LONG.trail * pulls); } } }
        else if (touched) for (let k = 0; k < 6; k++) spin(brush, null, mix(-1, 1, (k + 0.2 + 0.6 * chance()) / 6), LONG.lift * pulls);
        if (dipped && !dips) for (let k = 0; k < 6; k++) spin(brush, mid.set(cup.x + 0.03 * (2 * chance() - 1), cup.y, cup.z + 0.03 * (2 * chance() - 1)), mix(-0.9, 0.9, (k + 0.2 + 0.6 * chance()) / 6), 2 * LONG.lift * pulls);
      } else if (!touches) gone = 0;
      last.copy(tip); touched = touches; dipped = dips; let any = false;
      threads.forEach((t, n) => {
        const base = 2 * n * (M + 1); if (!t.on) { for (let i = 0; i < 2 * (M + 1); i++) at.setXYZ(base + i, 0, -9, 0); return; }
        any = true; a.copy(t.foot); b.set(t.x * HALF, t.up, 0).applyMatrix4(brush.matrixWorld); let long = a.distanceTo(b), bent = 0;
        if (t.cup) { const dx = b.x - a.x, dz = b.z - a.z, ox = a.x - cup.x, oz = a.z - cup.z, A = dx * dx + dz * dz, B = ox * dx + oz * dz, k = A > 1e-9 ? (-B + Math.sqrt(Math.max(0, B * B - A * (ox * ox + oz * oz - RIM.r * RIM.r)))) / A : 2; if (k < 1) { rim.lerpVectors(a, b, k); if (rim.y < RIM.y) { rim.y = RIM.y; const inner = a.distanceTo(rim); long = inner + rim.distanceTo(b); bent = inner / long; } } } // (over the rim, not through the cup)
        if (!t.parts && long > t.far) { t.parts = 1e-6; t.falls = 0; t.high.lerpVectors(bent ? rim : a, b, 0.5); t.low.copy(bent ? rim : t.high); } if (t.parts) { t.parts += dt / GOES; if (t.parts >= 1) { t.on = false; t.parts = 1; } }
        const gone = ease(t.parts), sinks = ease(2.5 * t.parts), stretch = Math.min(1, long / Math.max(1e-4, t.far)); eye.subVectors(camera.position, a); const near = eye.length() * pixel;
        if (t.parts) { t.falls += 4 * dt; t.high.y -= t.falls * dt; if (t.high.distanceTo(b) > 0.4 * t.far) t.high.sub(b).setLength(0.4 * t.far).add(b); if (!t.cup) t.low.y = Math.max(a.y, t.low.y - 2 * t.falls * dt); knee.lerpVectors(b, t.high, 0.5); knee.y -= 0.12 * t.far; } // (its upper end swings under the bristles)
        for (let i = 0; i <= M; i++) { // a line that sags a little, thick where it holds on, thin between; parted, its lower half (0 to HALFWAY) sinks back, its upper one shrinks up to the bristles
          const u = i / M, low = i <= HALFWAY; let w = 0.5 * THICK * t.thick * (0.3 + 0.7 * (2 * u - 1) ** 4) * (1 - 0.3 * stretch);
          if (!t.parts && bent) { if (u < bent) mid.lerpVectors(a, rim, u / bent); else mid.lerpVectors(rim, b, (u - bent) / (1 - bent)); } else if (!t.parts) { mid.lerpVectors(a, b, u); mid.y -= t.sags * long * (1 - 0.7 * stretch * stretch) * u * (1 - u); } else if (low) mid.lerpVectors(a, t.low, (i / HALFWAY) * (1 - sinks)); else { const k = ((M - i) / (M - HALFWAY - 1)) * (1 - 0.6 * gone); mid.copy(b).multiplyScalar((1 - k) * (1 - k)).addScaledVector(knee, 2 * k * (1 - k)).addScaledVector(t.high, k * k); }
          if (t.parts) w *= (low ? i === HALFWAY : i === HALFWAY + 1) ? 0 : low ? 1 - sinks : 1 - 0.8 * gone; if (!bent) mid.y = Math.max(mid.y, Math.min(a.y, b.y) - 0.002); if (w > 1e-6 && !(low && sinks === 1)) w = Math.max(1.15 * near, w);
          side.subVectors(b, a).cross(eye).normalize().multiplyScalar(w); at.setXYZ(base + 2 * i, mid.x - side.x, mid.y - side.y, mid.z - side.z); at.setXYZ(base + 2 * i + 1, mid.x + side.x, mid.y + side.y, mid.z + side.z);
        }
      });
      mesh.visible = any; if (any) at.needsUpdate = true;
    },
  };
}
