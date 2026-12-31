// A scene of lines for STRAIGHT UP, to try its rules, camera and wiring in the real frame before there is a real one. Never shipped: tools/studio-play-20270119/jet-lines.cjs
// gives it to the page in place of play/20270203/javelin.js, so its imports are read from there. Steering here is by the arrow keys and Space only; the round pad does nothing yet.
import * as core from './jet-core.js';
import { gateAt, placeAt, road } from './jet-course.js';
import { createCamera, wholeFov } from './jet-camera.js';
export async function create(ctx) {
  const { THREE, hud, stage } = ctx, way = road(), V = ({ x, y, z }) => new THREE.Vector3(x, z, -y), cam = createCamera({ calm: ctx.reducedMotion });
  stage.centered = true; stage.scene.background = new THREE.Color(0xeef2f6); stage.light({ radius: 12 }); stage.camera.near = 0.3; stage.camera.far = 600;
  const line = (pts, color) => { const m = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color })); stage.scene.add(m); return m; };
  const grid = new THREE.GridHelper(700, 70, 0xb8c0c8, 0xd2d8de); grid.position.set(60, 0, 100); stage.scene.add(grid);
  const loops = way.gates.map((g) => { const { u, w } = { u: 0, w: 0 }, pts = []; const h = g.kind === 'shelf' ? 2.6 : g.high; if (g.r) for (let i = 0; i <= 32; i++) pts.push(V(placeAt(way, g.s, g.u + g.r * Math.cos(i * Math.PI / 16), g.w + g.r * Math.sin(i * Math.PI / 16)))); else for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]]) pts.push(V(placeAt(way, g.s, g.u + a * g.wide, g.w + b * h))); return line(pts, g.tight ? 0xe08000 : 0x2468d0); });
  const bodies = [0x1450e0, 0xd02020, 0xd0a800, 0x10a040].map((color) => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color }); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.8), m)); for (const a of [Math.PI / 4, -Math.PI / 4]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 0.03), m); w.rotation.y = a; g.add(w); } stage.scene.add(g); return g; });
  const pad = document.createElement('div'); pad.setAttribute('role', 'application'); pad.setAttribute('aria-label', 'Steer'); pad.className = 'jet-pad'; pad.textContent = 'STEER';
  hud.style('.jet-pad{width:calc(132 * var(--u));height:calc(132 * var(--u));border-radius:50%;border:2px solid currentColor;display:grid;place-items:center;font-size:calc(16 * var(--u))}');
  hud.custom(pad, { slot: 'left', name: 'steer' });
  const up = hud.button({ label: 'Stand up', slot: 'right', hold: true, big: true, keys: ['Space'], hint: 'Space' }), lamps = hud.lamps(), gauge = ctx.width >= 900 && ctx.height >= 600 && hud.gauge({ label: 'Speed', slot: 'center', min: 0, max: 34, value: 0, format: () => '' });
  const basis = new THREE.Matrix4();
  return { core, runOn: true, input: () => ({ keyX: ctx.input.axis('ArrowLeft', 'ArrowRight'), keyY: ctx.input.axis('ArrowDown', 'ArrowUp'), up: up.held }),
    again() { cam.cut(); },
    view: (state) => state.flyers.flatMap((_, k) => { const p = core.pose(state, k); return [p.x, p.y, p.z, p.heading, p.nose, p.bank]; }), angles: [3, 4, 5, 9, 10, 11, 15, 16, 17, 21, 22, 23],
    draw({ view, state, events, dt, phase }) {
      if (events.some((e) => e.type === 'back' && !e.car)) { cam.cut(); ctx.runner.cut(); }
      bodies.forEach((g, k) => { const [x, y, z, h, n, b] = view.slice(k * 6, k * 6 + 6), f = V({ x: Math.cos(n) * Math.cos(h), y: Math.cos(n) * Math.sin(h), z: Math.sin(n) }), l = V({ x: -Math.sin(h), y: Math.cos(h), z: 0 }), t = new THREE.Vector3().crossVectors(f, l), L = l.clone().multiplyScalar(Math.cos(b)).addScaledVector(t, -Math.sin(b)), T = new THREE.Vector3().crossVectors(L, f); basis.makeBasis(L, f, T); g.quaternion.setFromRotationMatrix(basis); g.position.copy(V({ x, y, z })); });
      const free = hud.free(), shot = cam.update(state, dt, free.width / free.height), eye = V(shot), to = V({ x: shot.x + Math.cos(shot.pitch) * Math.cos(shot.yaw), y: shot.y + Math.cos(shot.pitch) * Math.sin(shot.yaw), z: shot.z + Math.sin(shot.pitch) });
      stage.camera.position.copy(eye); stage.camera.lookAt(to); stage.camera.fov = wholeFov(shot.fov, free.height, window.innerHeight); stage.camera.updateProjectionMatrix(); lamps.set(state.share); if (gauge) gauge.set(Math.max(0, state.flyers[0].v));
      window.__jet = { free, shot: { ...shot }, fov: stage.camera.fov, hud: true };
    },
    display: (state) => ({ big: state.score, up: 'PLACE', down: `${state.flyers[0].place} OF 4` }), react: { crash: { sound: 'miss', flash: 'Crash', hit: true } }, outcome: (r) => (r.won ? 'First over the line.' : `Place ${r.place}.`), demo: { skill: 0.85, words: 'Autopilot playing' } };
}
