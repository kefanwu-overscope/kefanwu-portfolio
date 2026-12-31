// BEAT THE CURE: what shows a newcomer the next move without words. One row of green arrowheads runs along the way the hand should go, and goes when the hand has understood.
import * as THREE from 'three';

const ease = (u) => { const t = u < 0 ? 0 : u > 1 ? 1 : u; return t * t * (3 - 2 * t); }, SMALL = 1e-6;
const N = 72; // pieces along the way

export function makeGuide({ own, scene }) {
  const g = own(new THREE.BufferGeometry()), p = new THREE.BufferAttribute(new Float32Array(6 * (N + 1)), 3), run = new THREE.BufferAttribute(new Float32Array(4 * (N + 1)), 2), index = [];
  for (let i = 0; i < N; i++) index.push(2 * i, 2 * i + 1, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 2); g.setAttribute('position', p); g.setAttribute('run', run); g.setIndex(index);
  const uniforms = { uTime: { value: 0 }, uLong: { value: 1 }, uWide: { value: 0.05 }, uShown: { value: 0 }, uStill: { value: 0 } };
  const material = own(new THREE.ShaderMaterial({ uniforms, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 run; varying vec2 vRun; void main() { vRun = run; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    // run.x metres along, run.y -1 to 1 across. An arrowhead is a band bent back towards its sides; a dark edge keeps it readable on pale print and on black cloth.
    fragmentShader: `varying vec2 vRun; uniform float uTime, uLong, uWide, uShown, uStill;
      void main() { float every = 1.25 * uWide, a = abs(vRun.y), at = (vRun.x + 0.5 * uWide * a - uTime * 0.34) / every, f = fract(at) * every, soft = max(fwidth(vRun.x), 1e-5) + 0.0004, thick = 0.4 * uWide;
        float dark = smoothstep(0.0, soft, f) * (1.0 - smoothstep(thick + 0.016, thick + 0.016 + soft, f)), core = smoothstep(0.008, 0.008 + soft, f) * (1.0 - smoothstep(thick + 0.008, thick + 0.008 + soft, f)) * (1.0 - smoothstep(0.84, 0.88, a)); dark *= 1.0 - smoothstep(0.97, 1.0, a);
        float ends = smoothstep(0.0, 0.05, vRun.x) * (1.0 - smoothstep(uLong - 0.045, uLong - 0.005, vRun.x)), wave = mix(0.62 + 0.38 * sin(6.2832 * (vRun.x / max(uLong, 0.12) - uTime * 0.9)), 1.0, uStill);
        gl_FragColor = vec4(mix(vec3(0.004, 0.035, 0.018), vec3(0.18, 0.95, 0.42), core), dark * (0.35 + 0.65 * core) * ends * uShown * mix(1.0, wave, 0.55)); }` }));
  const mesh = new THREE.Mesh(g, material); mesh.frustumCulled = false; mesh.renderOrder = 9; mesh.visible = false; mesh.name = 'the way to go'; scene.add(mesh);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), side = new THREE.Vector3(), eye = new THREE.Vector3(); let key = '', wanted = false, points = null, wide = 0.05;
  function lay(camera) { // the ribbon always shows its face to the eye
    const n = points.length, far = [0]; for (let i = 1; i < n; i++) far.push(far[i - 1] + points[i].distanceTo(points[i - 1])); const long = far[n - 1] || SMALL; uniforms.uLong.value = long; uniforms.uWide.value = wide; let k = 0;
    const at = (d, to) => { while (k < n - 2 && far[k + 1] < d) k++; return to.lerpVectors(points[k], points[k + 1], Math.min(1, (d - far[k]) / (far[k + 1] - far[k] || SMALL))); };
    for (let i = 0; i <= N; i++) { const d = (i / N) * long; k = 0; at(Math.max(0, d - 0.012), a); at(Math.min(long, d + 0.012), b); side.subVectors(b, a); at(d, a); eye.subVectors(camera.position, a); side.cross(eye).normalize().multiplyScalar(wide / 2); for (const s of [-1, 1]) { const j = 2 * i + (s > 0 ? 1 : 0); p.setXYZ(j, a.x + s * side.x, a.y + s * side.y, a.z + s * side.z); run.setXY(j, d, s); } }
    p.needsUpdate = run.needsUpdate = true;
  }
  return {
    mesh,
    // way: { key, points() -> [Vector3], wide } or null for none; one that is new comes when the old one has gone
    show(way) { wanted = Boolean(way); if (way && way.key === key && way.live) points = way.points(); if (way && way.key !== key && uniforms.uShown.value < 0.02) { key = way.key; points = way.points(); wide = way.wide || 0.05; } else if (way && way.key !== key) wanted = false; },
    move(dt, camera, still) { const u = uniforms.uShown, to = wanted ? 1 : 0; u.value += Math.sign(to - u.value) * Math.min(Math.abs(to - u.value), dt / (to ? 0.25 : 0.14)); uniforms.uStill.value = still ? 1 : 0; if (!still) uniforms.uTime.value += dt; mesh.visible = u.value > 0.01 && Boolean(points); if (mesh.visible) lay(camera); material.opacity = ease(u.value); },
    clear() { key = ''; wanted = false; uniforms.uShown.value = 0; mesh.visible = false; },
  };
}
