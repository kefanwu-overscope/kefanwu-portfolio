// HOT SEAT: the sheet one sees, flat or bent by any amount. The Mk.7 seat's is the published one (seat-sheet-20261224.js at the site's root), folded by its own numbers; the practice parts are drawn the same way from
// seat-parts.js. All of them in this game's units: 100 mm. How thick the sheet is drawn is the published model's choice for showing; no word says it.
import * as THREE from 'three';
import { ROLL, seatSheet, foldSheet, triangles } from '../../seat-sheet-20261224.js';
import { installSeatFinish } from '../../studio-finishes-seat-20261224.js';
import { places, rolled } from './seat-fold.js';

export const K = 0.01, UNIT = 0.00386066; // this game's units a millimetre; the published model's
export const FACE = (ROLL[2] - ROLL[0]) / 2 / UNIT; // from the sheet's middle to either face as drawn

// The finishes of the published sheet, its cut edge and its bead (tools/seat-mk7-20261224/parts.mjs)
export function sheetMetals(own) {
  const make = (color, metalness, roughness, finish) => { const m = own(new THREE.MeshPhysicalMaterial({ color, metalness, roughness })); installSeatFinish(m, { finish }); return m; };
  return { face: make('#8f8f8f', 0.94, 0.42, { rolled: { tone: 0.12, grain: 0.11, marks: 0.7, wave: 0.9 } }), edge: make('#b6b6b6', 0.88, 0.5, { cut: { lines: 0.14 } }), bead: make('#8f8f8f', 0.94, 0.36, { rolled: { tone: 0, grain: 0, marks: 0, wave: 0, gloss: 1 } }) };
}

/* ---------- a practice part's sheet, in millimetres, in the words of the published one ---------- */
function plainSheet(part) {
  const points = [], seen = new Map(), list = [], names = Object.keys(part.panels), id = (u, v, zone) => { const k = `${Math.round(u * 100)},${Math.round(v * 100)}`; if (!seen.has(k)) { seen.set(k, points.length); points.push([u, v, zone]); } return seen.get(k); };
  names.forEach((name, zone) => {
    const { ring, holes } = part.panels[name], outer = []; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), on = part.bends.filter((b) => b.of === name).flatMap((b) => [b.at, [b.at[0] + b.along[0] * b.long, b.at[1] + b.along[1] * b.long]]).map((x) => [((x[0] - p[0]) * (q[0] - p[0]) + (x[1] - p[1]) * (q[1] - p[1])) / l / l, Math.abs((q[0] - p[0]) * (x[1] - p[1]) - (q[1] - p[1]) * (x[0] - p[0])) / l, x]).filter(([t, off]) => off < 1e-6 && t > 1e-6 && t < 1 - 1e-6).sort((a, b) => a[0] - b[0]); outer.push(p, ...on.map((o) => o[2])); });
    const made = triangles(outer, holes.map(([u, v, r]) => Array.from({ length: 48 }, (_, k) => { const a = -2 * Math.PI * k / 48; return [u + r * Math.cos(a), v + r * Math.sin(a)]; }))), ids = made.points.map(([u, v]) => id(u, v, zone)); for (const [a, b, c] of made.triangles) list.push([ids[a], ids[b], ids[c]]);
  });
  part.bends.forEach((bend, k) => {
    const zone = names.length + k, n = Math.max(4, Math.ceil(bend.degrees / 9)), on = (l, s) => id(bend.at[0] + bend.along[0] * l + bend.on[0] * s, bend.at[1] + bend.along[1] * l + bend.on[1] * s, zone), flip = bend.along[0] * bend.on[1] - bend.along[1] * bend.on[0] < 0;
    for (let i = 0; i < n; i++) { const a = on(0, i / n * bend.width), b = on(bend.long, i / n * bend.width), c = on(bend.long, (i + 1) / n * bend.width), d = on(0, (i + 1) / n * bend.width); for (const t of [[a, b, c], [a, c, d]]) list.push(flip ? [t[0], t[2], t[1]] : t); }
  });
  const sides = new Map(); for (const [a, b, c] of list) for (const [p, q] of [[a, b], [b, c], [c, a]]) sides.set(p * 1e6 + q, [p, q]); const next = new Map(); for (const [p, q] of sides.values()) if (!sides.has(q * 1e6 + p)) next.set(p, q);
  const flat = [], face = [], zone = [], out = [], index = [], add = (i, side, e) => { flat.push(points[i][0], points[i][1]); face.push(side); zone.push(points[i][2]); out.push(...e); return face.length - 1; };
  for (const side of [1, -1]) { const at = points.map((_, i) => add(i, side, [0, 0])); for (const [a, b, c] of list) index.push(...(side > 0 ? [at[a], at[b], at[c]] : [at[a], at[c], at[b]])); } const cut = index.length;
  for (const [p, q] of next) { const [a, b] = [points[p], points[q]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], i = add(p, 1, e), j = add(p, -1, e), k = add(q, 1, e), m = add(q, -1, e); index.push(i, j, m, i, m, k); }
  return { count: face.length, flat, face, zone, out, index, cut };
}
function foldPlain(part, sheet, amounts, position, normal) {
  const names = Object.keys(part.panels), chain = places(part, amounts), N = names.length;
  for (let i = 0; i < sheet.count; i++) {
    let u = sheet.flat[2 * i], v = sheet.flat[2 * i + 1], X, Y, Z, O; const z = sheet.zone[i], eu = sheet.out[2 * i], ev = sheet.out[2 * i + 1], h = sheet.face[i];
    if (z < N) [X, Y, Z, O] = chain.get(names[z]);
    else { const b = part.bends[z - N], f = chain.get(b.of), du = u - b.at[0], dv = v - b.at[1], s = du * b.on[0] + dv * b.on[1], l = du * b.along[0] + dv * b.along[1], tilt = (amounts[b.name] || 0) * b.degrees * Math.PI / 180 * s / b.width, [far, high] = rolled(s, tilt), c = Math.cos(tilt), n = Math.sin(tilt); X = [0, 0, 0]; Y = [0, 0, 0]; Z = [0, 0, 0]; O = [0, 0, 0];
      for (let k = 0; k < 3; k++) { const a = f[0][k] * b.along[0] + f[1][k] * b.along[1], o = f[0][k] * b.on[0] + f[1][k] * b.on[1], w = f[2][k] * b.way, o2 = o * c + w * n; X[k] = a * b.along[0] + o2 * b.on[0]; Y[k] = a * b.along[1] + o2 * b.on[1]; Z[k] = (w * c - o * n) * b.way; O[k] = f[3][k] + f[0][k] * b.at[0] + f[1][k] * b.at[1] + a * l + o * far + w * high; } u = v = 0; }
    const edge = eu || ev; for (let k = 0; k < 3; k++) { position[3 * i + k] = (O[k] + X[k] * u + Y[k] * v + Z[k] * h * FACE) * K; normal[3 * i + k] = edge ? X[k] * eu + Y[k] * ev : Z[k] * h; }
  }
}

// One part's sheet: { mesh, fold(amounts, rims), mark(names, color, strength) }. mark lays a colour over some panels: the line that is chosen, or what has met something.
export function createSheet({ own, part, metals, low = false }) {
  const seat = part.key === 'seat', sheet = seat ? seatSheet({ round: low ? 32 : 48, step: 5, across: low ? 5 : 7 }) : plainSheet(part), position = new Float32Array(3 * sheet.count), normal = new Float32Array(3 * sheet.count), mm = seat ? 1 / UNIT : 1, uv = new Float32Array(2 * sheet.count);
  for (let i = 0; i < sheet.count; i++) { const u = sheet.flat[2 * i] * mm, v = sheet.flat[2 * i + 1] * mm, edge = sheet.out[2 * i] || sheet.out[2 * i + 1]; uv[2 * i] = edge ? u * 0.8 + v * 0.6 + (u * 0.6 - v * 0.8) * 0.7 : u; uv[2 * i + 1] = edge ? sheet.face[i] : v; }
  const geometry = own(new THREE.BufferGeometry()), at = new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage), way = new THREE.BufferAttribute(normal, 3).setUsage(THREE.DynamicDrawUsage), index = sheet.index instanceof Array ? Uint16Array.from(sheet.index) : sheet.index;
  geometry.setAttribute('position', at); geometry.setAttribute('normal', way); geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geometry.setIndex(new THREE.BufferAttribute(index, 1)); geometry.addGroup(0, sheet.cut, 0); geometry.addGroup(sheet.cut, index.length - sheet.cut, 1);
  const mesh = new THREE.Mesh(geometry, [metals.face, metals.edge]); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; const names = seat ? null : Object.keys(part.panels), scale = K / UNIT, FLAT = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0]], zones = [...(names || ['back', ...part.bends.map((b) => b.name)]), ...part.bends.map((b) => b.name)];
  let was = ''; const covers = [];
  return { mesh, sheet, part,
    fold(amounts = {}, rims = 0) {
      let key = `${rims}`; for (const b of part.bends) key += `|${(amounts[b.name] || 0).toFixed(4)}`; if (key === was) return false; was = key;
      if (seat) { foldSheet(sheet, { bends: amounts, rims, place: FLAT }, position, normal); for (let i = 0; i < position.length; i++) position[i] *= scale; } else foldPlain(part, sheet, amounts, position, normal); at.needsUpdate = way.needsUpdate = true; return true;
    },
    cover(material) { // a second skin over some panels
      const g = own(new THREE.BufferGeometry()); g.setAttribute('position', at); g.setAttribute('normal', way); const list = new Uint32Array(sheet.cut), ix = new THREE.BufferAttribute(list, 1).setUsage(THREE.DynamicDrawUsage); g.setIndex(ix); g.setDrawRange(0, 0); const skin = new THREE.Mesh(g, material); skin.frustumCulled = false; skin.renderOrder = 3; mesh.add(skin); let shown = null; covers.push(skin);
      return { mesh: skin, show(which, rolls = false) { const key_ = (which || []).join(); if (key_ === shown) return; shown = key_; const set = new Set((which || []).flatMap((n) => zones.map((z, i) => (z === n && (!rolls || i >= zones.length - part.bends.length) ? i : -1)))); /* (rolls: only the strips that are bent) */ let n = 0; for (let t = 0; t < sheet.cut; t += 3) if (set.has(sheet.zone[index[t]]) && set.has(sheet.zone[index[t + 1]]) && set.has(sheet.zone[index[t + 2]])) { list[n++] = index[t]; list[n++] = index[t + 1]; list[n++] = index[t + 2]; } g.setDrawRange(0, n); ix.needsUpdate = true; } };
    } };
}
