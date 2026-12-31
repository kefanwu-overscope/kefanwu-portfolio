// Fetching and unpacking for the hall: a queue that takes the nearest first, model files, pictures, and the plain boxes of the stand-in.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fetchProjectBuffer } from '../../../studio-inspector-loader.js';

// A zipped file may keep its numbers as differences in byte planes (asset.extras.packed: [bufferView, bytes a number, numbers a row]).
// The same as `unpack` in project-model-tour-assets-20261221.js, kept here so that the hall need not fetch the tours' module.
export function unpack(buffer) {
  const head = new DataView(buffer); if (head.getUint32(0, true) !== 0x46546c67) throw new Error('not a GLB file');
  const length = head.getUint32(12, true), json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, length))), start = 20 + length + 8;
  for (const [index, size, width] of json.asset?.extras?.packed || []) {
    const { byteOffset = 0, byteLength } = json.bufferViews[index], count = byteLength / size, rows = count / width, from = new Uint8Array(buffer.slice(start + byteOffset, start + byteOffset + byteLength)), wide = size === 2;
    const to = wide ? new Uint16Array(buffer, start + byteOffset, count) : new Uint8Array(buffer, start + byteOffset, count), mask = wide ? 0xffff : 0xff;
    for (let c = 0; c < width; c++) for (let r = 0, at = c * rows, last = 0; r < rows; r++, at++) { const z = wide ? from[at] | (from[at + count] << 8) : from[at]; last = (last + ((z >>> 1) ^ -(z & 1))) & mask; to[r * width + c] = last; }
  }
  return buffer;
}

// rank(): smaller comes first, asked anew each time a place gets free, because the visitor walks on meanwhile.
export function createQueue({ signal, atOnce = 6 }) {
  const waiting = []; let running = 0;
  const next = () => {
    while (running < atOnce && waiting.length && !signal.aborted) {
      let best = 0; waiting.forEach((job, i) => { if (job.rank() < waiting[best].rank()) best = i; }); const [job] = waiting.splice(best, 1); running++;
      job.run().then(job.yes, job.no).finally(() => { running--; next(); });
    }
  };
  signal.addEventListener('abort', () => { for (const job of waiting.splice(0)) job.no(new DOMException('The hall was left.', 'AbortError')); }, { once: true });
  return { add: (rank, run) => new Promise((yes, no) => { waiting.push({ rank, run, yes, no }); queueMicrotask(next); }), get busy() { return running + waiting.length; } };
}

const NAMES = { uv1: 'uvLight', _light: 'lightHere', color: 'seen', _mat: '_mat', position: 'position', normal: 'normal', uv: 'uv' };
// A mesh as the hall's shaders want it: the attributes under our names, nothing else.
function tidy(geometry) {
  const out = new THREE.BufferGeometry(); out.setIndex(geometry.index); for (const [name, attribute] of Object.entries(geometry.attributes)) if (NAMES[name]) out.setAttribute(NAMES[name], attribute);
  out.boundingSphere = geometry.boundingSphere; out.boundingBox = geometry.boundingBox; if (!out.boundingSphere) out.computeBoundingSphere(); return out;
}

export function createFiles({ signal, renderer, base = '', most = 8 }) {
  const loader = new GLTFLoader(), stats = { bytes: 0, files: [] };
  const fetched = async (url) => {
    const response = await fetch(url, { signal }); if (!response.ok) throw new Error(`${url}: ${response.status}`); return response;
  };
  // -> [{ name, geometry, matrix, material: name }]
  async function meshes(entry) {
    if (entry.shapes) return boxes(entry.shapes);
    const buffer = unpack(await fetchProjectBuffer(entry.url, { signal })); stats.files.push(entry.url);
    const { scene } = await loader.parseAsync(buffer, ''); if (signal.aborted) throw new DOMException('The hall was left.', 'AbortError');
    scene.updateMatrixWorld(true); const out = [];
    scene.traverse((o) => { if (!o.isMesh) return; const named = o.userData.name || (o.parent && o.parent !== scene && o.parent.userData.name) || o.name; out.push({ name: named, geometry: tidy(o.geometry), matrix: o.matrixWorld.clone(), material: o.material.name }); o.material.dispose(); });
    return out;
  }
  async function texture(url, { colour = true, mips = true } = {}) {
    const image = await createImageBitmap(await (await fetched(url)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); stats.files.push(url);
    if (signal.aborted) { image.close(); throw new DOMException('The hall was left.', 'AbortError'); }
    const t = new THREE.Texture(image); t.flipY = false; t.colorSpace = colour ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = mips; t.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = mips ? Math.min(most, renderer.capabilities.getMaxAnisotropy()) : 1;
    t.wrapS = t.wrapT = colour ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.needsUpdate = true; t.addEventListener('dispose', () => image.close()); return t;
  }
  return { meshes, texture, stats };
}

function boxes(shapes) {
  return Object.entries(shapes).map(([name, list]) => {
    const position = [], normal = [], uv = [], row = [], index = [], q = new THREE.Vector3(), turn = new THREE.Matrix4();
    for (const { center, size, turn: degrees = 0, row: r } of list) {
      const box = new THREE.BoxGeometry(...size), first = position.length / 3; box.applyMatrix4(turn.makeRotationY(degrees * Math.PI / 180).setPosition(...center));
      for (let i = 0; i < box.attributes.position.count; i++) { q.fromBufferAttribute(box.attributes.position, i); position.push(q.x, q.y, q.z); q.fromBufferAttribute(box.attributes.normal, i); normal.push(q.x, q.y, q.z); uv.push(0, 0); row.push(r); }
      for (const i of box.index.array) index.push(first + i); box.dispose();
    }
    const geometry = new THREE.BufferGeometry(); for (const [key, data, wide] of [['position', position, 3], ['normal', normal, 3], ['uv', uv, 2], ['_mat', row, 1]]) geometry.setAttribute(key, new THREE.Float32BufferAttribute(data, wide));
    geometry.setIndex(index); geometry.computeBoundingSphere(); return { name, geometry, matrix: new THREE.Matrix4(), material: 'paint' };
  });
}
