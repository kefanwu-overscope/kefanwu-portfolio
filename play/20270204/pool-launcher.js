// The Pool Sniper itself, on the table behind the cue ball: the project page's published model, part by part, moved by the very functions the published tour draws with
// (pool-frame-20261229.js, pool-shapes-20261229.js; in their millimetres). Nothing is added to it. What this play makes up is only how it is laid on the table: it rests on its
// lower rear or front edge, on a cushion or over a ball, tilted just so far that the tip meets the cue ball where the visitor chose.
//
// For drawing, its 70 parts are laid together into a few meshes, one for each surface that has a finish of its own and one for all the plain ones; a number at every corner says
// which moving part (or link of the chain) it belongs to, and a short table tells the graphics card where each of those stands. What is thrown as a shadow is a coarse copy.
import * as THREE from 'three';
import { chainPins, clearing, CUE, FRONT, FULL, LINKS, OPEN, REST, turnOf, UNIT as U } from '../../pool-frame-20261229.js';
import { linkPlace, RESTING, standing, writeTube } from '../../pool-shapes-20261229.js';
import { BALL, TABLE } from './pool-physics.js';
import { BUILD } from './pool-table.js';

const M = 0.001, TIP = (CUE.tip + FRONT) * M, AXIS = CUE.z * M;
const POOL = Object.freeze({ R: BALL.radius, HX: TABLE.halfLength, HY: TABLE.halfWidth, top: BUILD.top }); // the table it stands on: the balls' radius, half the bed, how high the rail is (metres); snooker-game.js lays it on another one
const AWAY = new Set(['marks', 'ball', 'chuck', 'turning_tool', 'live_centre', 'tailstock', 'vise', 'vise_jaw', 'end_mill', 'epoxy', 'plasma_table', 'torch', 'test_bolt']); // the tour's machines and marks
const MOVES = new Set(['rack', 'latches', 'cue', 'trigger', 'pinion', 'motor_turns', 'rocker', 'chain', 'tubes']);
const SHADOW = new Set(['side_plate', 'floor', 'front_plate', 'offset_plate', 'front_standoffs', 'cover', 'spacers', 'motor_gearbox', 'motor_can', 'motor_cap', 'motor_mount', 'battery_box', 'switch_mount', 'laser_mount', 'laser_body', 'slide_outer', 'rack', 'slide_inner', 'cue', 'cue_base', 'cue_tip', 'trigger_frame_1', 'trigger_frame_2']);

// Corners closer together than `cell` become one, and triangles that vanish by it are left out: a corner's number for each corner of what is left.
function thin(position, index, cell) {
  const seen = new Map(), to = new Uint32Array(position.count), left = []; for (let i = 0; i < position.count; i++) { const key = ((Math.round(position.getX(i) / cell) + 8192) * 16384 + Math.round(position.getY(i) / cell) + 8192) * 16384 + Math.round(position.getZ(i) / cell) + 8192, was = seen.get(key); if (was === undefined) { seen.set(key, i); to[i] = i; } else to[i] = was; }
  const n = index ? index.count : position.count; for (let i = 0; i < n; i += 3) { const a = index ? index.getX(i) : i, b = index ? index.getX(i + 1) : i + 1, c = index ? index.getX(i + 2) : i + 2; if (to[a] !== to[b] && to[b] !== to[c] && to[a] !== to[c]) left.push(a, b, c); }
  return { to, left };
}
const MOVE = { head: 'attribute float aPart; uniform vec4 uParts[PARTS]; vec3 partTurn(vec3 v) { vec4 p = uParts[int(aPart + 0.5)]; return vec3(v.x * p.z + v.z * p.w, v.y, v.z * p.z - v.x * p.w); }\n', shift: '{ vec4 p = uParts[int(aPart + 0.5)]; transformed = partTurn(transformed); transformed.x += p.x; transformed.z += p.y; }' };

// a round window over the cue ball, and a wide lane from it up the picture, along the line: whatever of the body stands there between the eye and the balls is seen through. And whatever reaches over the cue ball in the picture (all of
// the body where it stands up over a cushion or a ball) is glass from side to side, so that no half of a machine hangs before the table
const GLASS = '#include <dithering_fragment>\n\tif (uGlass.w > 0.0) { vec2 q = (gl_FragCoord.xy - uGlass.xy) / uGlass.z; float lane = smoothstep(0.6, 2.4, q.y), over = smoothstep(0.3, 2.0, q.y); q.y = min(q.y, 0.0); gl_FragColor.a *= mix(1.0, min(mix(0.05, 1.0, smoothstep(mix(1.2, 2.0, lane), mix(2.1, 2.9, lane), length(q))), mix(1.0, 0.14, over)), uGlass.w); }';

export async function makeLauncher({ ctx, scene, own }) {
  const model = await ctx.models.detail('pool'), carrier = new THREE.Group(), stand = new THREE.Group(); carrier.name = 'launcher'; carrier.add(stand); stand.add(model.root); model.root.scale.setScalar(M / U); scene.add(carrier);
  const DETAIL = (ctx.lowTier || Math.min(innerWidth, innerHeight) < 600 ? 1.1 : 0.8) * U, SHADE = 6 * U, box = new THREE.Box3(), corner = new THREE.Vector3(), START = chainPins(RESTING.idler, turnOf(REST.rack));
  // the moving parts: a turn about the axis across, then a way in the plane of the side plate. 0 stands still, then the links of the chain, then the others as they are met
  const frames = [{ group: 'still' }], frameOf = (group, x, z) => { let i = frames.findIndex((f) => f.group === group && Math.abs(f.x - x) < 1e-5 && Math.abs(f.z - z) < 1e-5); if (i < 0) i = frames.push({ group, x, z }) - 1; return i; };
  for (let k = 0; k < LINKS; k++) frames.push({ link: k });
  const piles = new Map(), shade = [], tubes = [], pile = (key, material, renderOrder = 0) => { if (!piles.has(key)) piles.set(key, { key, material, renderOrder, list: [] }); return piles.get(key).list; };
  for (const mesh of model.nodes.slice()) {
    const { group } = mesh.userData, { name, material, geometry: g } = mesh; mesh.removeFromParent(); if (AWAY.has(group) || /^clear_(glint|line)/.test(name)) continue;
    const { shift } = standing(group, RESTING), at = mesh.position.toArray().map((v, k) => v - shift[k] * U), { position } = g.attributes, plain = !material.transparent && !/finish|source/.test(material.customProgramCacheKey());
    if (group === 'tubes') { tubes.push({ k: Number(name.slice(-1)), g, material }); continue; } // (they bend: worked out anew from their own formula)
    const moves = MOVES.has(group), links = name === 'chain', frame = moves && !links ? frameOf(group, at[0], at[2]) : 0, home = moves ? [0, at[1], 0] : mesh.position.toArray(), one = { g, home, part: links ? (i) => 1 + Math.min(LINKS - 1, Math.floor(i / (position.count / LINKS))) : () => frame, material };
    if (!moves) for (let i = 0; i < position.count; i += 7) box.expandByPoint(corner.fromBufferAttribute(position, i).add(mesh.position).multiplyScalar(1 / U)); // how much room the housing takes (mm)
    pile(plain ? (group.startsWith('cue') ? 'plain cue' : 'plain') : material.uuid, material, mesh.renderOrder).push(one); if (SHADOW.has(name)) shade.push(one);
  }
  const uGlass = { value: new THREE.Vector4(0, 0, 1, 0) }, uParts = { value: frames.map(() => new THREE.Vector4(0, 0, 1, 0)) }, define = (glsl) => glsl.replace('PARTS', frames.length);
  // lays parts together. look: colour, roughness, metal and shine of the plain ones go to the corners
  const together = (list, cell, { normals = true, uvs = false, look = false } = {}) => {
    const cut = list.map((o) => { const { to, left } = thin(o.g.attributes.position, o.g.index, cell), number = new Map(); for (const i of left) if (!number.has(i)) number.set(i, number.size); return { ...o, to, left, number }; }), n = cut.reduce((a, o) => a + o.number.size, 0), t = cut.reduce((a, o) => a + o.left.length, 0);
    const P = new Float32Array(n * 3), N = normals && new Int8Array(n * 4), UV = uvs && new Float32Array(n * 2), C = look && new Float32Array(n * 3), L = look && new Uint8Array(n * 4), K = new Uint8Array(n), index = n > 65535 ? new Uint32Array(t) : new Uint16Array(t); let base = 0, q = 0;
    for (const o of cut) {
      const { position: p, normal, uv, color } = o.g.attributes, m = o.material;
      for (const [i, k] of o.number) { const j = base + k, r = o.to[i]; P[3 * j] = p.getX(r) + o.home[0]; P[3 * j + 1] = p.getY(r) + o.home[1]; P[3 * j + 2] = p.getZ(r) + o.home[2]; K[j] = o.part(i); if (N) { N[4 * j] = Math.round(normal.getX(i) * 127); N[4 * j + 1] = Math.round(normal.getY(i) * 127); N[4 * j + 2] = Math.round(normal.getZ(i) * 127); } if (UV) { UV[2 * j] = uv.getX(i); UV[2 * j + 1] = uv.getY(i); }
        if (look) { const c = m.vertexColors && color; C[3 * j] = m.color.r * (c ? c.getX(i) : 1); C[3 * j + 1] = m.color.g * (c ? c.getY(i) : 1); C[3 * j + 2] = m.color.b * (c ? c.getZ(i) : 1); L[4 * j] = Math.round(m.roughness * 255); L[4 * j + 1] = Math.round(m.metalness * 255); L[4 * j + 2] = Math.round(m.specularIntensity * 255); }
        else if (m.vertexColors && color) (o.colors ||= []).push(j, color.getX(i), color.getY(i), color.getZ(i)); }
      for (const i of o.left) index[q++] = base + o.number.get(i); base += o.number.size;
    }
    const g = own(new THREE.BufferGeometry()), painted = cut.filter((o) => o.colors); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(K, 1)); if (N) g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); if (UV) g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); if (look) { g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aLook', new THREE.BufferAttribute(L, 4, true)); }
    if (painted.length) { const c = new Float32Array(n * 3).fill(1); for (const { colors } of painted) for (let i = 0; i < colors.length; i += 4) c.set(colors.slice(i + 1, i + 4), 3 * colors[i]); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
    g.setIndex(new THREE.BufferAttribute(index, 1)); return g;
  };
  const moving = (from, look, material = from.clone()) => { // the same surface, that also moves its parts
    material.onBeforeCompile = (shader, renderer) => {
      from.onBeforeCompile(shader, renderer); shader.uniforms.uParts = uParts; shader.uniforms.uGlass = uGlass; shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec4 uGlass;\nvoid main() {').replace('#include <dithering_fragment>', GLASS);
      shader.vertexShader = shader.vertexShader.replace('void main() {', `${define(MOVE.head)}${look ? 'attribute vec4 aLook; varying vec3 vLook;\n' : ''}void main() {${look ? ' vLook = aLook.xyz;' : ''}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n\tobjectNormal = partTurn(objectNormal);').replace('#include <begin_vertex>', `#include <begin_vertex>\n\t${MOVE.shift}`);
      if (look) shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec3 vLook;\nvoid main() {').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vLook.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vLook.y;').replace('#include <lights_physical_fragment>', THREE.ShaderChunk.lights_physical_fragment.replace('= specularIntensity;', '= vLook.z;'));
    };
    material.customProgramCacheKey = () => `${from.customProgramCacheKey()}|pool-parts-${frames.length}${look ? '-look' : ''}`; return own(material);
  };
  const put = (g, material, name, renderOrder = 0) => { const mesh = new THREE.Mesh(g, material); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = renderOrder; mesh.receiveShadow = false; model.root.add(mesh); return mesh; };
  for (const { key, material, renderOrder, list } of piles.values()) {
    // (the cue is drawn first and stays solid; everything else comes after the cloth, the balls and the line, so that these are seen through it)
    if (key.startsWith('plain')) { const m = moving(material, true); m.color.setRGB(1, 1, 1); m.vertexColors = true; m.name = `${key} parts`; m.transparent = key === 'plain'; put(together(list, DETAIL, { look: true }), m, m.name, m.transparent ? 4 : 0).receiveShadow = true; }
    else { const m = moving(material), clear = m.transparent; m.transparent = true; put(together(list, DETAIL, { uvs: list.every((o) => o.g.attributes.uv) }), m, material.name, clear ? 5 + renderOrder : 4).receiveShadow = !clear; }
  }
  // the two pieces of tubing in one
  let tube = null; { const each = tubes[0].g.attributes.position.count, n = tubes.length, g = own(new THREE.BufferGeometry()), ix = tubes[0].g.index, index = new Uint16Array(ix.count * n); tubes.forEach((_, t) => { for (let i = 0; i < ix.count; i++) index[t * ix.count + i] = ix.getX(i) + t * each; }); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(each * n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(each * n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(new THREE.BufferAttribute(index, 1)); const from = tubes[0].material, clear = own(from.clone()); clear.transparent = true; clear.onBeforeCompile = (shader, renderer) => { from.onBeforeCompile(shader, renderer); shader.uniforms.uGlass = uGlass; shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'uniform vec4 uGlass;\nvoid main() {').replace('#include <dithering_fragment>', GLASS); }; clear.customProgramCacheKey = () => `${from.customProgramCacheKey()}|glass`; put(g, clear, 'tubing', 4).receiveShadow = true; tube = { a: g.attributes, each: each * 3 }; }
  // the shadow: one plain body, drawn for the three lamps only when the launcher has moved
  const depth = own(new THREE.MeshDepthMaterial()); depth.onBeforeCompile = (shader) => { shader.uniforms.uParts = uParts; shader.vertexShader = shader.vertexShader.replace('void main() {', `${define(MOVE.head)}void main() {`).replace('#include <begin_vertex>', `#include <begin_vertex>\n\t${MOVE.shift}`); }; depth.customProgramCacheKey = () => `pool-parts-${frames.length}`;
  const body = put(together(shade, SHADE, { normals: false }), own(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), 'shadow', -2); body.castShadow = true; body.customDepthMaterial = depth;
  const size = { front: box.min.x * M, rear: box.max.x * M, left: box.min.y * M, right: box.max.y * M, top: box.max.z * M, long: box.max.x * M - TIP };
  let last = '', lastCue = null, lastRack = null, tilt = null, moved = true, bed = POOL; const been = new THREE.Vector3(), turnedTo = new THREE.Quaternion();
  const place = new THREE.Vector3(), way = new THREE.Quaternion(), tip = new THREE.Quaternion(), UPWARD = new THREE.Vector3(0, 1, 0), ACROSS = new THREE.Vector3(0, 0, 1), from = new THREE.Vector3();

  // How far the launcher has to lean forward so that its tip is at `high` over the cloth and nothing of it stands in the cloth, a cushion or a ball. u: metres behind the tip.
  function lean(x, y, angle, high, balls) {
    const { R, HX, HY, top } = bed;
    const c = Math.cos(angle), s = Math.sin(angle), need = (u, over, below) => Math.asin(Math.max(-0.3, Math.min(0.62, (over + below - high) / u))), front = size.front - TIP, rear = size.rear - TIP; let most = Math.max(need(front, 0, AXIS), need(rear, 0, AXIS));
    // its two long sides and the cue, each a line back from the ball: where does it leave the bed?
    for (const [side, start, below] of [[size.left, front, AXIS], [size.right, front, AXIS], [0, 0.012, 0.0062]]) { const ox = x + s * side, oy = y - c * side, exit = (o, d, h) => (d > 1e-6 ? (o + h) / d : d < -1e-6 ? (o - h) / d : Infinity), u = Math.max(start, Math.min(exit(ox, c, HX - 0.001), exit(oy, s, HY - 0.001))); if (u < (below === AXIS ? rear : front + 0.02)) most = Math.max(most, need(u, top + 0.0012, below)); }
    for (const b of balls) { if (!b.id || b.mode > 4) continue; const dx = x - b.x, dy = y - b.y, u = dx * c + dy * s, v = -(dx * s - dy * c); if (u > front - R && u < rear + R && v > size.left - R && v < size.right + R) most = Math.max(most, need(Math.max(front, u - R), 2 * R + 0.001, AXIS)); else if (u > R && u <= front - R && Math.abs(v) < R + 0.005) most = Math.max(most, need(Math.max(0.03, u - 0.01), 2 * R + 0.001, 0.0055)); }
    return most;
  }

  return {
    get tilt() { return tilt || 0; }, // how far it leans over a cushion or a ball just now
    model, carrier, size,
    lean: (x, y, angle, balls) => lean(x, y, angle, bed.R, balls), // how far it will lean there (radians), with the tip at the ball's middle
    // it turns to glass where it stands before the cue ball. x, y, r: the ball in the picture, pixels from the lower left; much: 0 to 1
    glass(x, y, r, much) { uGlass.value.set(x, y, Math.max(1, r), much); },
    get moved() { return moved; }, // since the last picture: only then its shadow is drawn anew
    set shaded(v) { body.visible = v; },
    on(table = POOL, where = scene) { bed = table; where.add(carrier); tilt = null; moved = true; }, // the same launcher on another table, in another scene
    // l: the core's launcher ({ x, y, angle, side, up, rack, cue, lift, clear }); balls: as they lie; dt: 0 or a jump sets the lean at once
    pose(l, balls, dt = 0) {
      const visible = l.clear < 0.999; moved = visible !== carrier.visible; carrier.visible = visible; if (!visible) { tilt = null; return; }
      const latch = Math.max(Math.min(1, Math.max(0, l.lift)) * OPEN, clearing(l.cue - l.rack)), m = { rack: l.rack, cue: l.cue, latch, idler: RESTING.idler, rocker: l.running ? 0.18 : 0 }, key = `${m.rack.toFixed(3)}|${m.cue.toFixed(3)}|${latch.toFixed(4)}|${m.rocker}`;
      if (key !== last) {
        last = key; moved = true; const table = uParts.value;
        frames.forEach((f, i) => { if (f.group && f.group !== 'still') { const { shift, turn } = standing(f.group, m); table[i].set(f.x + shift[0] * U, f.z + shift[2] * U, Math.cos(turn), Math.sin(turn)); } });
        if (lastRack !== m.rack) { lastRack = m.rack; const to = chainPins(m.idler, turnOf(m.rack)); for (let k = 0; k < LINKS; k++) { const a = linkPlace(START, k), b = linkPlace(to, k), c = a.c * b.c + a.s * b.s, s = a.c * b.s - a.s * b.c; table[1 + k].set((b.x - a.x * c + a.z * s) * U, (b.z - a.x * s - a.z * c) * U, c, -s); } }
        if (lastCue !== m.cue) { lastCue = m.cue; tubes.forEach(({ k }, t) => { const from = t * tube.each, p = tube.a.position.array.subarray(from, from + tube.each); writeTube(p, tube.a.normal.array.subarray(from, from + tube.each), k, m.cue); for (let i = 0; i < p.length; i++) p[i] *= U; }); tube.a.position.needsUpdate = tube.a.normal.needsUpdate = true; }
      }
      const c = Math.cos(l.angle), s = Math.sin(l.angle), { R } = bed, back = Math.sqrt(Math.max(0, R * R - l.side ** 2 - l.up ** 2)), high = R + l.up, want = lean(l.x + s * l.side, l.y - c * l.side, l.angle, high, balls); tilt = tilt === null || dt <= 0 ? want : tilt + (want - tilt) * (1 - Math.exp(-14 * dt));
      way.setFromAxisAngle(UPWARD, l.angle + Math.PI).multiply(tip.setFromAxisAngle(ACROSS, tilt)); const e = l.clear; // lifted off: up and back, over the rail
      place.set(l.x + s * l.side - c * back, high, -(l.y - c * l.side - s * back)); from.set(TIP, AXIS, 0).applyQuaternion(way); carrier.quaternion.copy(way); carrier.position.copy(place).sub(from); carrier.position.x -= c * 0.9 * e * e; carrier.position.z += s * 0.9 * e * e; carrier.position.y += 0.62 * e;
      if (been.distanceToSquared(carrier.position) > 1e-10 || Math.abs(turnedTo.dot(carrier.quaternion)) < 1 - 1e-10) { been.copy(carrier.position); turnedTo.copy(carrier.quaternion); moved = true; }
    },
    pull: (rack) => Math.min(1, Math.max(0, (rack - REST.rack) / (FULL.rack - REST.rack))),
  };
}
