// Pool Sniper: what is drawn on the cloth while aiming. Flat bands of light just over it: ONE straight line, the way the cue ball is shot, to the first ball or cushion (sight in pool-shots.js);
// the target ring of a practice shot, a mark under the balls that may be hit, and the head string. Nothing on the cloth shows where the balls touch (the round sight of pool-hud.js shows how much
// of the ball will be covered) or where they go then: the owner's wish, so no second line and no ghost ball may come here. Colours are the frame's own variables.
import * as THREE from 'three';
import { BALL, TABLE } from './pool-physics.js';

const HIGH = 0.0016, TAU = Math.PI * 2, MOST = 9000;
// on: another table's balls and bed; line: the places the line for a ball in hand runs through (none: the head string)
export function makeLines({ scene, own, css, on = {} }) {
  const { R = BALL.radius, line: limit = [[TABLE.headString, -TABLE.halfWidth], [TABLE.headString, TABLE.halfWidth]] } = on;
  const position = new Float32Array(MOST * 3), color = new Float32Array(MOST * 4), side = new Float32Array(MOST), geometry = own(new THREE.BufferGeometry()); let n = 0, at = () => 0.001, more = () => 1;
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage)); geometry.setAttribute('aColor', new THREE.BufferAttribute(color, 4).setUsage(THREE.DynamicDrawUsage)); geometry.setAttribute('aSide', new THREE.BufferAttribute(side, 1).setUsage(THREE.DynamicDrawUsage));
  const material = own(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: 'attribute vec4 aColor; attribute float aSide; varying vec4 vColor; varying float vSide; void main() { vColor = aColor; vSide = aSide; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec4 vColor; varying float vSide; void main() { float w = fwidth(vSide); gl_FragColor = vec4(vColor.rgb, vColor.a * (1.0 - smoothstep(1.0 - 1.6 * w, 1.0, abs(vSide)))); \n#include <colorspace_fragment>\n }' }));
  const mesh = new THREE.Mesh(geometry, material); mesh.frustumCulled = false; mesh.renderOrder = 3; mesh.name = 'lines'; scene.add(mesh);
  const tone = (name, fallback) => new THREE.Color(css(name, fallback)), IVORY = tone('--arcade-acrylic', '#fff1d8'), AMBER = tone('--arcade-lamp', '#ffb64d'), RED = tone('--arcade-hit', '#ff4a2e');
  const put = (x, y, c, a, s) => { if (n >= MOST) return; position[3 * n] = x; position[3 * n + 1] = HIGH; position[3 * n + 2] = -y; color[4 * n] = c.r; color[4 * n + 1] = c.g; color[4 * n + 2] = c.b; color[4 * n + 3] = a; side[n++] = s; };
  // a band along points; wide: half its width, or how wide it is at a place (x, y); from, to: how clear it is at its ends; dash: [on, off] in metres
  function band(points, wide, c, from = 1, to = from, dash = null, skip = 0) {
    let all = 0; for (let i = 1; i < points.length; i++) all += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]); if (all < 1e-5) return; let gone = 0, before = null; const W = typeof wide === 'function' ? wide : () => wide;
    const piece = (p, q, a, b) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y); if (l < 1e-7) return; const s = W(q[0], q[1]), t = W(p[0], p[1]), u = -y / l, v = x / l, now = [q[0] + u * s, q[1] + v * s, q[0] - u * s, q[1] - v * s], start = before || [p[0] + u * t, p[1] + v * t, p[0] - u * t, p[1] - v * t]; const [A, B] = [from + (to - from) * a / all, from + (to - from) * b / all];
      put(start[0], start[1], c, A, 1); put(start[2], start[3], c, A, -1); put(now[0], now[1], c, B, 1); put(now[0], now[1], c, B, 1); put(start[2], start[3], c, A, -1); put(now[2], now[3], c, B, -1); before = now; };
    for (let i = 1; i < points.length; i++) {
      const p = points[i - 1], q = points[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!l) continue; const at = (d) => [p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l]; let d = Math.max(0, skip - gone);
      if (!dash) { if (d < l) piece(at(d), q, gone + d, gone + l); } else { const round = dash[0] + dash[1]; while (d < l) { const t = (gone + d) % round; if (t < dash[0]) { const e = Math.min(l, d + dash[0] - t); piece(at(d), at(e), gone + d, gone + e); d = e + 1e-6; if (e < l) before = null; } else { d += round - t + 1e-6; before = null; } } }
      gone += l;
    }
  }
  const ring = (x, y, r, wide, c, a, from = 0, to = TAU) => { // each piece ends square to the radius, so a whole ring closes without a seam
    const k = Math.max(10, Math.ceil((to - from) / (r > 0.1 ? 0.08 : 0.13))), W = typeof wide === 'function' ? wide : () => wide, end = (i) => { const t = from + (to - from) * i / k, u = Math.cos(t), v = Math.sin(t), w = Math.min(r, W(x + r * u, y + r * v)); return [x + (r - w) * u, y + (r - w) * v, x + (r + w) * u, y + (r + w) * v]; };
    for (let i = 1, p = end(0); i <= k; i++) { const q = end(i); put(p[0], p[1], c, a, 1); put(p[2], p[3], c, a, -1); put(q[0], q[1], c, a, 1); put(q[0], q[1], c, a, 1); put(p[2], p[3], c, a, -1); put(q[2], q[3], c, a, -1); p = q; }
  };
  const arrow = (x, y, angle, size, c, a) => { const p = (t, d) => [x + Math.cos(angle + t) * d, y + Math.sin(angle + t) * d], [q, r, s] = [p(0, size), p(2.45, size * 0.92), p(-2.45, size * 0.92)]; put(q[0], q[1], c, a, 0); put(r[0], r[1], c, a, 0); put(s[0], s[1], c, a, 0); };
  return {
    mesh, material,
    // here(x, y): metres one pixel covers at that place; flat(x, y): how much wider a way must be drawn there, because the cloth is seen from the side
    begin(here, flat = () => 1) { n = 0; at = here; more = flat; }, done() { geometry.setDrawRange(0, n); for (const a of Object.values(geometry.attributes)) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = true; } mesh.visible = n > 0; },
    band, ring, arrow, IVORY, AMBER, RED,
    // the line: p is sight's answer, much: 0 to 1, how clear it is. It begins just before the ball.
    aim(p, much = 1) { const near = at(...p.from); band([p.from, p.to], (x, y) => Math.max(0.0013, 1.7 * (0.3 * near + 0.7 * at(x, y))), IVORY, 0.95 * much, 0.95 * much, null, R * 1.25); },
    // the cue ball may be taken and put somewhere else: a ring and four arrows round it
    grip(x, y, held) { const px = at(x, y), r = Math.max(R * 1.8, 22 * px), w = Math.max(0.002, 2 * px); ring(x, y, r, w, AMBER, 0.95); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, d = r + 5 * w; arrow(x + d * Math.cos(a), y + d * Math.sin(a), a, Math.max(0.014, 8 * px), AMBER, held ? 1 : 0.95); } },
    target(x, y, r, lit) { ring(x, y, r, (u, v) => Math.max(0.0024, 2 * at(u, v)) * more(u, v), AMBER, lit ? 1 : 0.95); ring(x, y, r / 2, r / 2, AMBER, lit ? 0.38 : 0.2); },
    mark(x, y, much) { ring(x, y, R * 1.6, Math.max(0.0014, 1.4 * at(x, y) * much), AMBER, 0.75 * Math.min(1.2, much)); },
    line() { band(limit, (x, y) => Math.max(0.0012, 1.2 * at(x, y)), IVORY, 0.7, 0.7, [0.03, 0.02]); },
  };
}
