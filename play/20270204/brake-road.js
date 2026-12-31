// What the brake play adds to the races' road (race-scenery-ground.js): the yellow bars where one has to brake, the white edges and the start line; and the
// boards that stand beside it. The place of all of it comes from brake-course.js, the same source the rules use. tools/studio-play-20270119/brakeSim.md
import * as THREE from 'three';
import { hash } from './race-material.js';

const EVERY = 4.4; // m from one yellow bar to the next

// For the landscape's `extra`: S is metres along the road, A metres to the left of its middle, there and here. The bars are deep in colour and glow a little, or they would be pale against the light.
export function roadPaint(zones) {
  const list = zones.map((z) => new THREE.Vector2(z.from, EVERY * Math.max(2, Math.round((z.to - z.from) / EVERY))));
  return { key: 'brake', uniforms: { uZones: { value: list }, uPaint: { value: 1 } },
    head: `
uniform vec2 uZones[${list.length}]; uniform float uPaint; vec3 gPaint;`,
    color: `
gPaint = vec3(0.0); {
	float q = abs(A), pa = max(px, fwidth(A) * 0.75), ps = max(fwidth(S) * 0.75, 0.004), edge = band(q - (half_ - 0.16), 0.075, pa) * (0.62 + 0.38 * worn); ground = mix(ground, white, edge); r = mix(r, 0.52, edge); gSlope *= 1.0 - 0.55 * edge;
	// the start and finish line
	float g = S - uRun.x; g -= uRun.y * floor(g / uRun.y + 0.5); if (q < half_ - 0.2) { float line_ = clamp((0.45 - abs(g)) / ps + 0.5, 0.0, 1.0), check = step(0.5, fract(floor((A + 40.0) / 0.45) * 0.5)) == step(0.5, fract(floor((g + 0.45) / 0.45) * 0.5)) ? 1.0 : 0.0; check = mix(check, 0.5, smoothstep(0.15, 0.5, max(ps, pa))); ground = mix(ground, mix(vec3(0.02), white, check), line_ * 0.96); r = mix(r, 0.5, line_); gSlope *= 1.0 - 0.6 * line_; }
	// yellow bars: hold the brake while they pass
	for (int k = 0; k < ${list.length}; k++) { float d = S - uZones[k].x; if (d < -0.6 || d > uZones[k].y + 0.6) continue; float bar = abs(fract(d / ${EVERY.toFixed(1)} + 0.5) - 0.5) * ${EVERY.toFixed(1)}; bar = mix(clamp((0.62 - bar) / ps + 0.5, 0.0, 1.0), 0.40, smoothstep(0.7, 2.2, ps)) * clamp((half_ - 0.42 - q) / pa + 0.5, 0.0, 1.0) * (0.72 + 0.28 * worn); vec3 yellow = vec3(0.86, 0.400, 0.004); ground = mix(ground, yellow, 0.95 * bar); gPaint += yellow * bar * 0.12; r = mix(r, 0.62, bar); gSlope *= 1.0 - 0.62 * bar; }
}`,
    glow: 'totalEmissiveRadiance += gPaint * uPaint;' };
}

/* ---------- the boards ---------- */

// All faces on one picture, drawn here: three, two and one stripes, and a chevron to the left and to the right.
function faces() {
  const w = 1024, h = 512, canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h; const c = canvas.getContext('2d'), cells = {};
  const cell = (name, x, y, cw, ch, back, draw) => {
    c.save(); c.beginPath(); c.rect(x, y, cw, ch); c.clip(); c.translate(x, y); c.fillStyle = back; c.fillRect(0, 0, cw, ch); draw(cw, ch);
    // reflecting sheet: a fine pattern of cells, a few scuffs, dirt at the foot
    c.globalAlpha = 0.07; c.strokeStyle = '#000'; c.lineWidth = 1; for (let k = -ch; k < cw + ch; k += 9) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + ch * 0.577, ch); c.moveTo(k, 0); c.lineTo(k - ch * 0.577, ch); c.stroke(); }
    for (let k = 0; k < 26; k++) { c.globalAlpha = 0.05 + 0.10 * hash(k, x, y); c.strokeStyle = hash(k, 5, x) > 0.5 ? '#1a1712' : '#fffaf0'; c.lineWidth = 0.6 + 1.6 * hash(k, 6, y); const px = cw * hash(k, 1, x), py = ch * hash(k, 2, x), a = 6.28 * hash(k, 3, y), l = 8 + 46 * hash(k, 4, y); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); c.stroke(); }
    const dirt = c.createLinearGradient(0, ch * 0.62, 0, ch); dirt.addColorStop(0, 'rgba(40,34,26,0)'); dirt.addColorStop(1, 'rgba(40,34,26,0.42)'); c.globalAlpha = 1; c.fillStyle = dirt; c.fillRect(0, 0, cw, ch); c.restore();
    cells[name] = [(x + 2) / w, 1 - (y + ch - 2) / h, (x + cw - 2) / w, 1 - (y + 2) / h];
  };
  [3, 2, 1].forEach((many, k) => cell(many, k * 340, 0, 336, 508, '#f2b01e', (cw, ch) => { c.fillStyle = '#0d0c0b'; const thick = 66, gap = 122, mid = ch / 2 + 6; for (let i = 0; i < many; i++) { const y = mid + (i - (many - 1) / 2) * gap; c.beginPath(); c.moveTo(-6, y + 84 + thick / 2); c.lineTo(cw + 6, y - 84 + thick / 2); c.lineTo(cw + 6, y - 84 - thick / 2); c.lineTo(-6, y + 84 - thick / 2); c.fill(); } c.lineWidth = 12; c.strokeStyle = '#0d0c0b'; c.beginPath(); c.roundRect(12, 12, cw - 24, ch - 24, 24); c.stroke(); }));
  return { canvas, cells };
}
function chevronFace() {
  const s = 512, canvas = document.createElement('canvas'); canvas.width = canvas.height = s; const c = canvas.getContext('2d'); c.fillStyle = '#0b0b0c'; c.fillRect(0, 0, s, s);
  // pointing to the right; the other hand is the same picture turned over
  c.fillStyle = '#f4efe4'; c.beginPath(); const y = s / 2, a = 176, t = 150, x = 96; c.moveTo(x, y - a); c.lineTo(x + t, y - a); c.lineTo(x + t + a * 0.98, y); c.lineTo(x + t, y + a); c.lineTo(x, y + a); c.lineTo(x + a * 0.98, y); c.closePath(); c.fill();
  c.lineWidth = 10; c.strokeStyle = '#f4efe4'; c.beginPath(); c.roundRect(16, 16, s - 32, s - 32, 30); c.stroke();
  c.globalAlpha = 0.09; c.strokeStyle = '#000'; c.lineWidth = 1; for (let k = -s; k < 2 * s; k += 9) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + s * 0.577, s); c.moveTo(k, 0); c.lineTo(k - s * 0.577, s); c.stroke(); }
  for (let k = 0; k < 30; k++) { c.globalAlpha = 0.05 + 0.10 * hash(k, 71); c.strokeStyle = hash(k, 5, 72) > 0.5 ? '#1a1712' : '#8d8a84'; c.lineWidth = 0.6 + 1.8 * hash(k, 6, 73); const px = s * hash(k, 1, 74), py = s * hash(k, 2, 75), q = 6.28 * hash(k, 3, 76), l = 10 + 60 * hash(k, 4, 77); c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(q) * l, py + Math.sin(q) * l); c.stroke(); }
  c.globalAlpha = 1; return canvas;
}
const picture = (canvas, sharp) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = sharp; return t; };

// A plate with round corners and a turned edge, w by h, its lower edge at y; face: the part of the picture on its front.
function plate(w, h, y, [u0, v0, u1, v1], turned = false) {
  const r = 0.035, shape = new THREE.Shape(); shape.moveTo(-w / 2 + r, 0); shape.lineTo(w / 2 - r, 0); shape.quadraticCurveTo(w / 2, 0, w / 2, r); shape.lineTo(w / 2, h - r); shape.quadraticCurveTo(w / 2, h, w / 2 - r, h); shape.lineTo(-w / 2 + r, h); shape.quadraticCurveTo(-w / 2, h, -w / 2, h - r); shape.lineTo(-w / 2, r); shape.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0);
  const g = new THREE.ShapeGeometry(shape, 4), uv = g.attributes.uv, p = g.attributes.position; for (let k = 0; k < p.count; k++) { const a = p.getX(k) / w + 0.5; uv.setXY(k, u0 + (u1 - u0) * (turned ? 1 - a : a), v0 + (v1 - v0) * p.getY(k) / h); } g.translate(0, y, 0.0062); return g;
}
function join(list) { let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index.count; } const P = new Float32Array(3 * n), N = new Float32Array(3 * n), I = new Uint16Array(m); let a = 0, b = 0; for (const g of list) { for (let k = 0; k < g.index.count; k++) I[b++] = g.index.getX(k) + a; P.set(g.attributes.position.array, 3 * a); N.set(g.attributes.normal.array, 3 * a); a += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setIndex(new THREE.BufferAttribute(I, 1)); return out; }

// The boards and chevrons, as one mesh for each of their parts. A car that runs into one knocks it down: touch(car) every frame, update(dt), reset().
export function createBoards({ boards, chevrons }, { anisotropy = 8 } = {}) {
  const root = new THREE.Group(), owned = []; root.name = 'brake-boards'; const own = (x) => { owned.push(x); return x; };
  const { canvas, cells } = faces(), stripes = own(picture(canvas, anisotropy)), arrow = own(picture(chevronFace(), anisotropy));
  const reflecting = (map, light) => own(new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: light, roughness: 0.74, metalness: 0 })), board = reflecting(stripes, 0.34), chevron = reflecting(arrow, 0.42);
  const back = own(new THREE.MeshStandardMaterial({ color: 0x83878b, roughness: 0.46, metalness: 0.8 })), rubber = own(new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.86 }));
  const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }, tube = (r, h, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, h, 10); g.translate(x, y + h / 2, z); return g; }, bolt = (x, y) => { const g = new THREE.CylinderGeometry(0.011, 0.012, 0.008, 6); g.rotateX(Math.PI / 2); g.translate(x, y, 0.009); return g; };
  // its frame: sheet and two ribs behind it, two tubes, four bolts, a heavy rubber foot
  const stand = (w, h, y) => ({ metal: join([box(w - 0.02, h - 0.02, 0.011, 0, y + h / 2, 0), box(w * 0.86, 0.035, 0.022, 0, y + h * 0.22, -0.016), box(w * 0.86, 0.035, 0.022, 0, y + h * 0.78, -0.016), ...[-1, 1].flatMap((s) => [tube(0.0135, y + h * 0.84, s * w * 0.29, 0.02, -0.038), bolt(s * w * 0.29, y + h * 0.22), bolt(s * w * 0.29, y + h * 0.78)])]), foot: join([box(w * 0.92, 0.055, 0.36, 0, 0.0275, -0.03), box(w * 0.80, 0.03, 0.26, 0, 0.068, -0.03)]) });
  const tall = stand(0.60, 0.90, 0.26), low = stand(0.72, 0.72, 0.20), stands = [], sets = [];
  // (heading: the way the car goes there; a board looks back along it)
  boards.forEach((b, k) => stands.push({ x: b.x, z: b.z, turn: b.heading + Math.PI - b.side * 0.10 + (hash(k, 8) - 0.5) * 0.06, face: `${b.stripes}`, frame: 'tall' })); chevrons.forEach((c, k) => stands.push({ x: c.x, z: c.z, turn: c.heading + Math.PI + (hash(k, 9) - 0.5) * 0.08, face: c.hand, frame: 'low' }));
  const kinds = { 3: [plate(0.60, 0.90, 0.26, cells[3]), board, 'face'], 2: [plate(0.60, 0.90, 0.26, cells[2]), board, 'face'], 1: [plate(0.60, 0.90, 0.26, cells[1]), board, 'face'], right: [plate(0.72, 0.72, 0.20, [0, 0, 1, 1]), chevron, 'face'], left: [plate(0.72, 0.72, 0.20, [0, 0, 1, 1], true), chevron, 'face'], tallMetal: [tall.metal, back, 'tall'], tallFoot: [tall.foot, rubber, 'tall'], lowMetal: [low.metal, back, 'low'], lowFoot: [low.foot, rubber, 'low'] };
  for (const [name, [geometry, material, by]] of Object.entries(kinds)) { const list = stands.filter((s) => (by === 'face' ? s.face === name : s.frame === by)); if (!list.length) { geometry.dispose(); continue; } own(geometry); const mesh = new THREE.InstancedMesh(geometry, material, list.length); sets.push({ mesh, list }); mesh.onBeforeShadow = () => { mesh.count = mesh.userData.near; }; mesh.onAfterShadow = () => { mesh.count = mesh.userData.seen; }; mesh.castShadow = !name.endsWith('Foot'); mesh.receiveShadow = true; mesh.frustumCulled = false; root.add(mesh); own({ dispose: () => mesh.dispose() }); }
  let stale = true; const from = new THREE.Vector3(1e9, 0, 0), look = new THREE.Vector3(), looked = new THREE.Vector3(), q = new THREE.Quaternion(), tip = new THREE.Quaternion(), axis = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  // (it falls flat, never on an edge: on its back, or on its face when struck from behind; at LIE it rests on its foot's edge and its top)
  const LIE = 1.70, put = (s) => { const f = s.fall; q.setFromAxisAngle(up, s.turn + (f?.spin || 0)); p.set(s.x, 0, s.z); if (f) { const a = s.turn + f.spin; p.x += f.x; p.z += f.z; p.y = (f.way < 0 ? 0.21 : 0.15) * Math.sin(f.lean) + f.hop; q.premultiply(tip.setFromAxisAngle(axis.set(f.way * Math.cos(a), 0, -f.way * Math.sin(a)), f.lean)); } (s.matrix ||= new THREE.Matrix4()).compose(p, q, one); stale = true; };
  for (const s of stands) put(s);
  // Only those before the camera are drawn, and only those beside the car a second time for the shadow, whose light reaches no further than that.
  const FAR_OFF = 150, NEAR_BY = 17; function pack(camera, car) {
    camera.getWorldDirection(look); if (!stale && from.distanceToSquared(camera.position) < 2 && looked.dot(look) > 0.998) return; stale = false; from.copy(camera.position); looked.copy(look);
    for (const { mesh, list } of sets) { let k = 0; for (const near of [true, false]) { for (const s of list) { const [x, , z] = s.matrix.elements.slice(12, 15), dx = x - from.x, dz = z - from.z, close = Math.hypot(x - car.x, z - car.z) < NEAR_BY; if (close !== near || !close && (dx * look.x + dz * look.z < -4 || dx * dx + dz * dz > FAR_OFF * FAR_OFF)) continue; mesh.setMatrixAt(k++, s.matrix); } if (near) mesh.userData.near = k; } mesh.count = mesh.userData.seen = k; mesh.instanceMatrix.needsUpdate = true; }
  }
  return { root, stands, pack,
    // car: { x, z, heading, vx, vz }; half, nose, tail: how far it reaches. Tells how many it has just hit.
    touch(car, { half, nose, tail }) { const v = Math.hypot(car.vx, car.vz); if (v < 1) return 0; const s = Math.sin(car.heading), c = Math.cos(car.heading); let hits = 0; for (const b of stands) { if (b.fall) continue; const dx = b.x - car.x, dz = b.z - car.z, along = dx * s + dz * c, across = dx * c - dz * s; if (along > nose + 0.1 || along < -tail || Math.abs(across) > half + 0.32) continue; const push = 0.62 * v; b.fall = { x: 0, z: 0, hop: 0, up: 0.9 + 0.05 * v, vx: car.vx * 0.62 + c * across * 1.6, vz: car.vz * 0.62 - s * across * 1.6, way: (car.vx * Math.sin(b.turn) + car.vz * Math.cos(b.turn)) > 0.35 * v ? 1 : -1, lean: 0.12, rate: 2.2 + 0.22 * push, spin: 0, twist: across * 2.4 }; hits++; } return hits; },
    update(dt) { if (dt > 0) for (const s of stands) { const f = s.fall; if (!f || f.still) continue; f.x += f.vx * dt; f.z += f.vz * dt; f.up -= 9.8 * dt; f.hop += f.up * dt; if (f.hop < 0) { f.hop = 0; f.up = f.up < -1.2 ? -0.25 * f.up : 0; } const rub = f.hop > 0 ? 0.4 : 5.5, k = Math.exp(-rub * dt); f.vx *= k; f.vz *= k; f.twist *= k; f.spin += f.twist * dt; f.rate += 9 * Math.sin(f.lean) * dt; f.lean += f.rate * dt; if (f.lean > LIE) { f.lean = LIE; f.rate = f.rate > 1.4 ? -0.22 * f.rate : 0; } if (Math.hypot(f.vx, f.vz) < 0.05 && f.lean > LIE - 0.02 && !f.hop) f.still = true; put(s); } },
    reset() { for (const s of stands) if (s.fall) { s.fall = null; put(s); } },
    dispose() { root.removeFromParent(); for (const x of owned) x.dispose(); } };
}
