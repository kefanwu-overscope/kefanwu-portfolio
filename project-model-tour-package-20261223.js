// A second studio package for a tour (2026-12-24): the project's own manifest format (studio-motion-v1: a manifest, one geometry file, and a
// file of stored poses if it has one) read as one of the tour's asset files, so a chapter's parts load after the tour has started.
//
//   assets.files.making = { file: the making's manifest, reader: (files) => readPackage(files, { stored: true }) }
//
// The assets module calls the reader instead of its GLB reader and gets { scene, bytes, steps }: a group with one node for each part of the
// manifest (its name and place as there), and under it one mesh for each material the part wears; `steps` are the small pieces of work that
// fill it ([name, run]), taken one at a time by the same queue as every other file. The materials are the inspector's own (its settings and
// finishes), so a part looks as it would on the page's own model. Afterwards package.controls(slot name) are a slot's uniforms, and
// package.set(piece, seconds) writes a stored pose.
import * as THREE from 'three';
import { readBufferView } from './studio-motion-runtime.js?v=page-integrated-20260930';
import { finishesFor, installStudioFinish } from './studio-finishes-20261223.js';
import { carbonOf, creaseMap } from './studio-finishes-carbon-20261223.js';
import { readStoredPoses } from './stored-poses-20261223.js';

async function bytesOf(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  let bytes = new Uint8Array(await response.arrayBuffer());
  // (a server that names the encoding has already undone it)
  if (bytes[0] === 0x1f && bytes[1] === 0x8b) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  return bytes;
}

function materialOf(source) {
  const [r, g, b, a = 1] = source.baseColor, opacity = source.opacity ?? a;
  const material = new THREE.MeshPhysicalMaterial({ name: source.name, color: new THREE.Color().setRGB(r, g, b), metalness: source.metalness ?? 0, roughness: source.roughness ?? 0.5, opacity,
    transparent: opacity < 0.999, depthWrite: opacity >= 0.999, side: source.doubleSide ? THREE.DoubleSide : THREE.FrontSide, clearcoat: source.clearcoat ?? 0, clearcoatRoughness: source.clearcoatRoughness ?? 0.3, ior: 1.45 });
  if (source.emissive) material.emissive.fromArray(source.emissive);
  material.emissiveIntensity = source.emissiveIntensity ?? 1;
  material.userData.source = source;
  if (source.finish) installStudioFinish(material, source);
  return material;
}

export async function readPackage({ url, signal, priority }) {
  const response = await fetch(url, { signal, priority });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  const manifest = await response.json(), options = { signal, priority }, { geometry } = manifest.buffers, poses = manifest.storedPoses;
  const [packed, stored] = await Promise.all([bytesOf(new URL(geometry.url, url), options), poses ? bytesOf(new URL(poses.url, url), options) : null, finishesFor(manifest)]);
  const buffer = packed.buffer.byteLength === packed.byteLength ? packed.buffer : packed.slice().buffer;
  const scene = new THREE.Group(), materials = manifest.materials.map(materialOf), pieces = new Map(), geometries = new Map(), steps = [];
  const posed = new Map(Object.entries(poses?.pieces || {}).map(([name, piece]) => [piece.node, name]));
  for (const node of manifest.nodes) steps.push([`read ${node.name}`, () => {
    const key = JSON.stringify(node.geometry), made = geometries.get(key) || {};
    if (!made.attributes) {
      made.attributes = {};
      for (const name of ['position', 'normal', 'uv', 'attributeOpacity']) if (node.geometry[name]) {
        const from = readBufferView(buffer, node.geometry[name]);
        made.attributes[name] = new THREE.BufferAttribute(posed.has(node.name) && name !== 'uv' ? from.slice() : from, node.geometry[name].itemSize || (name === 'uv' ? 2 : 3), Boolean(node.geometry[name].normalized));
      }
      made.index = node.geometry.index ? new THREE.BufferAttribute(readBufferView(buffer, node.geometry.index), 1) : null;
      made.groups = (node.geometry.groups?.length ? node.geometry.groups : [{ start: 0, count: made.index?.count ?? made.attributes.position.count, materialIndex: 0 }]).map(({ start, count, materialIndex }) => {
        const part = new THREE.BufferGeometry();
        for (const [name, attribute] of Object.entries(made.attributes)) part.setAttribute(name, attribute);
        part.setIndex(made.index); part.setDrawRange(start, count);
        if (!made.sphere) { part.computeBoundingSphere(); made.sphere = part.boundingSphere; }
        part.boundingSphere = made.sphere;
        return { part, materialIndex };
      });
      geometries.set(key, made);
    }
    const holder = new THREE.Group(), { position = [0, 0, 0], quaternion = [0, 0, 0, 1], scale = [1, 1, 1] } = node.transform || {};
    holder.name = node.name; holder.position.fromArray(position); holder.quaternion.fromArray(quaternion); holder.scale.fromArray(scale);
    for (const { part, materialIndex } of made.groups) {
      const mesh = new THREE.Mesh(part, materials[node.materialIndices[materialIndex]]);
      if (posed.has(node.name)) mesh.frustumCulled = false;
      holder.add(mesh);
    }
    scene.add(holder);
  }]);
  let shapes = null;
  if (stored) steps.push(['read the stored poses', () => { shapes = readStoredPoses(poses, stored); }]);
  if (stored) for (const [node, name] of posed) steps.push([`bind ${name}`, () => {
    const piece = shapes.bind(name, scene.children.find((child) => child.name === node).children[0]), relief = shapes.relief(name);
    pieces.set(name, piece); piece.set(0);
    // (both faces of a film take the folds of the one stored relief)
    if (relief) { const map = creaseMap(relief); for (const material of materials) { const own = carbonOf(material); if (own?.creases) own.creases.value = map; } }
  }]);
  const byName = new Map(materials.map((material) => [material.name, material]));
  return { scene, steps, bytes: packed.byteLength + (stored?.byteLength || 0), nodes: manifest.nodes,
    controls: (slot) => carbonOf(byName.get(slot)), set: (name, seconds) => pieces.get(name)?.set(seconds), materials };
}
