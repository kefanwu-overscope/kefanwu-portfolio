// What stands close beside CONE RUSH's road, over what the landscape brings itself (barriers, tyres, stand, tents, flags): light frames across the road where a new part begins, slim posts at an even
// step, and people behind the barrier. All of it in the landscape's own light. Where: beside() in steering-look.js. Shows things; no rules. tools/studio-play-20270119/steering.md
import * as THREE from 'three';
import { PAINT } from './race-scenery-props.js';
import { createPosts } from './race-rush.js';
import { ROOM, beside } from './steering-look.js';

const HIGH = 5.1, WIDE = ROOM - 0.65, DEEP = 0.34, BAND = 1.02; // m: a frame's height and half its width, its depth, how high its panel is

// One frame across the road in its own axes: x to the left, y up, z the way one drives.
function frame() {
  const out = { position: [], normal: [], aTint: [], aLook: [], index: [] };
  const face = (a, b, c, d, tint, look, sky = 1) => { const u = b.map((v, i) => v - a[i]), v = d.map((w, i) => w - a[i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, k = out.position.length / 3; for (const p of [a, b, c, d]) { out.position.push(...p); out.normal.push(...n.map((q) => q / l)); out.aTint.push(...tint, sky); out.aLook.push(...look); } out.index.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const box = ([x0, y0, z0], [x1, y1, z1], tint, look = [0.4, 0, 0]) => { face([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tint, look); face([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tint, look); face([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], tint, look); face([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], tint, look); face([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], tint, look); face([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], tint, look); };
  for (const side of [1, -1]) { const x = side * WIDE; for (const z of [-DEEP, DEEP]) box([x - 0.06, 0, z - 0.06], [x + 0.06, HIGH, z + 0.06], PAINT.white, [0.6, 0, 0]); for (let y = 0.7; y < HIGH - BAND; y += 0.95) box([x - 0.035, y, -DEEP], [x + 0.035, y + 0.06, DEEP], PAINT.white, [0.6, 0, 0]); box([x - 0.5, 0, -0.62], [x + 0.5, 0.34, 0.62], PAINT.dark, [0.3, 0, 0]); }
  for (const y of [HIGH - BAND, HIGH - 0.09]) for (const z of [-DEEP, DEEP]) box([-WIDE, y, z - 0.05], [WIDE, y + 0.09, z + 0.05], PAINT.white, [0.6, 0, 0]);
  // its panel: long slanted fields, orange in the middle and white and dark towards its ends, seen from both sides
  const cuts = [-WIDE, -7.6, -6.2, -5.4, 5.4, 6.2, 7.6, WIDE], tones = [PAINT.dark, PAINT.white, PAINT.dark, PAINT.orange, PAINT.dark, PAINT.white, PAINT.dark], low = HIGH - BAND + 0.09, high = HIGH - 0.09, slant = 0.30;
  for (const [k, tone] of tones.entries()) for (const side of [1, -1]) { const [a, b] = [cuts[k], cuts[k + 1]], z = side * (DEEP + 0.055), la = k ? slant : 0, lb = k < tones.length - 1 ? slant : 0, q = [[a - la, low, z], [b - lb, low, z], [b + lb, high, z], [a + la, high, z]]; if (side < 0) q.reverse(); face(...q, tone, [0.35, 0, 0], 2.4); } // (more of the sky's light, as the flags have: orange stays orange on the side away from the sun)
  return out;
}

export function createSide(world) {
  const { gantries, posts, folk } = beside(), root = new THREE.Group(), one = frame(), owned = [], keep = (o) => { owned.push(o); return o; }, many = one.position.length / 3, list = { position: [], normal: [], aTint: [], aLook: [] }, index = []; root.name = 'steering-side';
  gantries.forEach(({ x, z, heading }, k) => { const c = Math.cos(heading), s = Math.sin(heading); for (let i = 0; i < many; i++) { const at = (a, dx, dy, dz) => { const [p, q, r] = a.slice(3 * i, 3 * i + 3); return [dx + c * p + s * r, dy + q, dz - s * p + c * r]; }; list.position.push(...at(one.position, x, 0, z)); list.normal.push(...at(one.normal, 0, 0, 0)); } list.aTint.push(...one.aTint); list.aLook.push(...one.aLook); index.push(...one.index.map((i) => i + k * many)); });
  const g = keep(new THREE.BufferGeometry()); for (const [name, size] of [['position', 3], ['normal', 3], ['aTint', 4], ['aLook', 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list[name], size)); g.setIndex(index); const frames = new THREE.Mesh(g, world.props.parts[0].material); frames.name = 'steering-gantries'; frames.frustumCulled = false; frames.castShadow = true; root.add(frames);
  // people: the same pictures, in the same light, as those on the stand
  const crowd = world.props.group.getObjectByName('scenery-people'); if (crowd) { const p = keep(new THREE.InstancedBufferGeometry()), base = crowd.geometry; p.index = base.index; for (const name of ['position', 'normal', 'uv']) if (base.attributes[name]) p.setAttribute(name, base.attributes[name]); p.setAttribute('aPlace', new THREE.InstancedBufferAttribute(new Float32Array(folk.flatMap(({ x, z }) => [x, world.heightAt(x, z), z, 1])), 4)); p.setAttribute('aWho', new THREE.InstancedBufferAttribute(new Float32Array(folk.flatMap(({ who }) => [who, 0])), 2)); p.instanceCount = folk.length; const mesh = new THREE.Mesh(p, crowd.material); mesh.name = 'steering-people'; mesh.frustumCulled = false; root.add(mesh); }
  const slim = createPosts(posts, { light: 0xff6a1f }); root.add(slim.root);
  return { root, posts: slim, gantries, dispose() { slim.dispose(); for (const o of owned) o.dispose(); root.removeFromParent(); } };
}
