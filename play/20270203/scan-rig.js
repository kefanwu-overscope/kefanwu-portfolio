// The scanner of POINT CLOUD NINE: the project page's own model with fewer triangles (tools/studio-play-20270119/scan-rig.mjs), its parts moved by the
// page's own motion module. What does not move against each other is one mesh; finishes are the page's, the plain ones gathered into one material that
// reads colour, roughness and metal from the vertices.
import * as THREE from 'three';
import { fetchProjectBuffer } from '../../studio-inspector-loader.js';
import { applyPhotoFinish } from '../../studio-photo-materials.js?v=steel-20261216';
import { installSourceMaterial } from '../../studio-inspector-materials.js?v=refined-20260930';
import { FILM_RENDER_ORDER, filmOf, finishesFor, installStudioFinish } from '../../studio-finishes-20261223.js';
import { SLEEVES, TRAVEL, beltLine, placeOf, sleevePoints, toModel } from '../../studio-scanner-motion-20261223.js';
import { RIG } from './scan-rig-file.js';

const LENS = [194.5, 129.5, 209.5]; // mm in the CAD's axes: where the page's tour lets the beam leave the sensor

function finish(source) {
  const [r, g, b, a = 1] = source.baseColor || [0.35, 0.35, 0.35, 1], opacity = source.opacity ?? a;
  const material = new THREE.MeshPhysicalMaterial({ name: source.name, color: new THREE.Color().setRGB(r, g, b), opacity, side: source.doubleSide ? THREE.DoubleSide : THREE.FrontSide, transparent: opacity < 0.999 || source.transparent === true, depthWrite: source.depthWrite ?? opacity >= 0.999,
    metalness: source.metalness ?? 0, roughness: source.roughness ?? 0.5, clearcoat: source.clearcoat ?? 0, clearcoatRoughness: source.clearcoatRoughness ?? 0.3, ior: source.ior ?? 1.45 });
  const worn = applyPhotoFinish('scanner', material, source); material.userData.source = worn; material.userData.motionUniforms = {}; installSourceMaterial(material, worn); if (worn.finish) installStudioFinish(material, worn); return material;
}

export async function loadRig(ctx) {
  const raw = await fetchProjectBuffer(new URL(`../../${RIG}`, import.meta.url).href, { signal: ctx.signal }), buffer = raw.buffer ? raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) : raw, bytes = new Uint8Array(buffer), length = new DataView(buffer).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + length))), base = 4 + length;
  await finishesFor({ materials: Object.values(head.materials) }); const finishes = Object.fromEntries(Object.entries(head.materials).map(([k, source]) => [k, ctx.own(finish(source))]));
  const unpack16 = (at, n) => { const out = new Uint16Array(n); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i] + 256 * bytes[at + n + i]) & 65535; out[i] = v; } return out; }, unpack8 = (at, n) => { const out = new Int8Array(n); let v = 0; for (let i = 0; i < n; i += 1) { v = (v + bytes[at + i]) & 255; out[i] = v > 127 ? v - 256 : v; } return out; };
  const shared = ctx.own(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 0 }));
  shared.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'attribute vec2 surface; varying vec2 vSurface;\nvoid main() { vSurface = surface;');
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', 'varying vec2 vSurface;\nvoid main() {').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vSurface.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vSurface.y;');
  }; shared.customProgramCacheKey = () => 'scan-shared-1';
  const root = new THREE.Group(), model = new THREE.Group(), rides = new Map(); root.name = 'scanner'; model.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2); root.add(model); // (the package's own axes have z up)
  const ride = (name) => { if (!rides.has(name)) { const g = new THREE.Group(); g.name = name; rides.set(name, g); model.add(g); } return rides.get(name); };
  for (const c of head.chunks) {
    const n = c.corners, geometry = new THREE.BufferGeometry(), place = new Float32Array(3 * n), normal = new Int8Array(3 * n); let at = base + c.at;
    for (let k = 0; k < 3; k += 1, at += 2 * n) { const v = unpack16(at, n); for (let i = 0; i < n; i += 1) place[3 * i + k] = head.low[k] + head.size * v[i] / 65535; }
    for (let k = 0; k < 3; k += 1, at += n) { const v = unpack8(at, n); for (let i = 0; i < n; i += 1) normal[3 * i + k] = v[i]; }
    geometry.setAttribute('position', new THREE.BufferAttribute(place, 3)); geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true)); geometry.setIndex(new THREE.BufferAttribute(unpack16(at, c.count), 1));
    let material = shared; const film = c.own >= 0 && head.materials[c.own].finish?.film;
    if (c.own < 0) {
      const color = new Float32Array(3 * n), surface = new Float32Array(2 * n); let i = 0;
      for (const [m, count] of c.ranges) { const f = finishes[m]; for (const end = i + count; i < end; i += 1) { color[3 * i] = f.color.r; color[3 * i + 1] = f.color.g; color[3 * i + 2] = f.color.b; surface[2 * i] = f.roughness; surface[2 * i + 1] = f.metalness; } }
      geometry.setAttribute('color', new THREE.BufferAttribute(color, 3)); geometry.setAttribute('surface', new THREE.BufferAttribute(surface, 2));
    } else { material = finishes[c.own]; if (!geometry.attributes.objectCoordinates) geometry.setAttribute('objectCoordinates', geometry.attributes.position); }
    const mesh = new THREE.Mesh(geometry, material); mesh.castShadow = !film && !/^screw/.test(c.rides); mesh.receiveShadow = !film; if (film) { mesh.renderOrder = FILM_RENDER_ORDER; const behind = filmOf(material)?.before; if (behind) mesh.onBeforeRender = behind; } ride(c.rides).add(mesh);
  }

  // the belt, a smooth band round motor and idler, and the two sleeves: they bend, so their points are worked out from the pose
  const BELT = 110, SIDES = 8, RINGS = 34, belt = new THREE.BufferGeometry(), tube = (rings, sides, closed) => { const list = []; for (let i = 0; i + 1 < rings; i += 1) for (let j = 0; j < (closed ? sides : sides - 1); j += 1) { const a = i * sides + j, b = i * sides + (j + 1) % sides; list.push(a, b, a + sides, b, b + sides, a + sides); } return list; };
  belt.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 4 * BELT), 3)); belt.setIndex(tube(BELT, 4, true)); const band = new THREE.Mesh(belt, finishes[head.belt]); band.frustumCulled = false; ride('gantry').add(band); finishes[head.belt].side = THREE.DoubleSide;
  const shapeBelt = (across) => { const line = beltLine(across), p = belt.attributes.position; for (let i = 0; i < BELT; i += 1) { const [x, y, tx, ty] = line.at(line.total * i / (BELT - 1) * 0.9999); [[-0.4, 174], [-0.4, 180], [0.7, 180], [0.7, 174]].forEach(([d, z], j) => { const q = toModel([x - ty * d, y + tx * d, z]); p.setXYZ(4 * i + j, ...q); }); } p.needsUpdate = true; belt.computeVertexNormals(); };
  const sleeves = Object.keys(SLEEVES).map((name) => { const g = new THREE.BufferGeometry(), m = finishes[head[`sleeve_${name}`]]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * RINGS * SIDES), 3)); g.setIndex(tube(RINGS, SIDES, true)); const uv = new Float32Array(2 * RINGS * SIDES); for (let i = 0; i < RINGS; i += 1) for (let j = 0; j < SIDES; j += 1) { uv[2 * (i * SIDES + j)] = j / SIDES; uv[2 * (i * SIDES + j) + 1] = i / RINGS * 24; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('objectCoordinates', g.attributes.position); m.side = THREE.DoubleSide; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = true; model.add(mesh); return { name, g }; });
  const shapeSleeve = ({ name, g }, pose) => { const points = sleevePoints(name, pose, { rings: RINGS, sides: SIDES }), p = g.attributes.position; for (let i = 0; i < p.count; i += 1) p.setXYZ(i, ...toModel([points[3 * i], points[3 * i + 1], points[3 * i + 2]])); p.needsUpdate = true; g.computeVertexNormals(); };

  const lens = new THREE.Object3D(); lens.position.set(...toModel(LENS)); ride('pan').add(lens);
  const bent = { belt: null, sleeves: [null, null] }; let turn = 0;
  // pose: { lift, across } from 0 to 1 over the travel that is free of contact, { tilt, pan } in radians, { press } the stop cap
  function pose({ lift = 0.5, across = 0.5, tilt = 0, pan = 0, press = 0 } = {}, all = false) {
    const mix = ([a, b], u) => a + (b - a) * Math.min(1, Math.max(0, u)), p = { lift: mix(TRAVEL.lift, 0.12 + 0.88 * lift), across: mix(TRAVEL.across, 0.03 + 0.97 * across), tilt, pan, press };
    for (const [name, group] of rides) { if (name === 'fixed') continue; const to = placeOf(name, p); group.position.fromArray(to.position); group.quaternion.fromArray(to.quaternion); }
    if (bent.belt === null || Math.abs(bent.belt - p.across) > 0.4) { bent.belt = p.across; shapeBelt(p.across); }
    turn = 1 - turn; sleeves.forEach((s, i) => { const key = p.lift + 1.7 * p.across; if (all || bent.sleeves[i] === null || (i === turn && Math.abs(bent.sleeves[i] - key) > 0.6)) { bent.sleeves[i] = key; shapeSleeve(s, p); } });
  }
  pose({}, true); root.updateWorldMatrix(true, true); const box = new THREE.Box3().setFromObject(ride('fixed')), size = box.getSize(new THREE.Vector3()), middle = box.getCenter(new THREE.Vector3());
  model.position.set(-middle.x, -box.min.y, -middle.z); // stands on y = 0 over the middle, the sensor's side towards +z
  return { root, size, pose, lens, triangles: head.chunks.reduce((sum, c) => sum + c.count / 3, 0) };
}
