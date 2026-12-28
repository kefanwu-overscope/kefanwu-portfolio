import * as THREE from 'three';
import { createStudioInspector } from '/studio-inspector.js';
import { createParts } from './parts.js';
import { depthPasses } from './depth.js';
import { arrivalLayers } from './arrival.js';

// stage.html?key=<project>&step=cover|frames|lines|arrival|see: one project, one step, one page. The model is opened exactly as tools/white-studio/export.js
// opens it for the published covers (900 x 600 at selection, the package's own camera, progress 0, an opaque white page behind it that takes part
// in transmission), and a picture is taken exactly as there: the canvas drawn at that size, copied to an opaque white one, encoded by the browser.
const params = new URLSearchParams(location.search), key = params.get('key'), step = params.get('step');
const canvas = document.querySelector('canvas'), output = document.createElement('canvas'), flat = output.getContext('2d', { alpha: false });
const project = await (await fetch(`/__home/projects/${key}/project.json`)).json();
const card = step === 'frames' ? (await import(`/__home/projects/${key}/${params.get('card')}.mjs`)).default : null;
// The package's stored movement is loaded unless its settings say it is not to be used, or the card has a pass of its own and no use for it.
const stored = project.package.storedMotion !== false && !(card?.pose && !card.progress);
const list = (name) => (params.get(name) || '').split(',').filter(Boolean).map(Number);

let last = null, parts = null, at = null, said = null, guest = null;
const inspector = createStudioInspector({
  canvas, transparentBackground: false, backgroundColor: 0xffffff, quality: 'high', manifestUrl: () => `/${project.package.manifest}`,
  derivativeFrames: project.cover?.derivativeFrames === true, onStatus: (status) => { said = status; }, afterRender: (frame) => { last = frame; },
  sourceMotion: stored,
  // A pass of the card's own needs every part by itself; without one, parts that move alike are one mesh, as on the pages.
  ...(card?.pose ? { batchParts: false, beforeRender({ nodes, manifest, renderer }) {
    if (at === null) return false;
    parts ??= createParts(nodes, manifest, card.cut);
    parts.pose(card, at);
    renderer.shadowMap.needsUpdate = true; // the page's shadow is kept from frame to frame unless it is asked for
    return false;
  } } : {}),
  ...(step === 'see' ? { batchParts: false, beforeRender({ nodes, renderer }) { if (guest) { for (const node of nodes) node.visible = false; renderer.shadowMap.needsUpdate = true; } return false; } } : {}),
});

const save = async (name, data) => { if (!(await fetch(`/__save/${name}`, { method: 'POST', body: data })).ok) throw new Error(`Could not save ${name}`); };
const encode = (type, quality) => new Promise((resolve, reject) => output.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Encoding failed'))), type, quality));
async function capture(width, height, { lossless = false } = {}) {
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
  output.width = width; output.height = height; inspector.resize();
  await new Promise((resolve, reject) => requestAnimationFrame(() => {
    try { flat.fillStyle = '#ffffff'; flat.fillRect(0, 0, width, height); flat.drawImage(canvas, 0, 0, width, height); resolve(); } catch (error) { reject(error); }
  }));
  return lossless ? encode('image/png') : encode('image/webp', width > 1280 ? .94 : .87);
}

const STEPS = {
  async cover() {
    for (const width of list('widths')) await save(`cover/${width}.webp`, await capture(width, width * 2 / 3));
    await save('cover/1800.png', await capture(1800, 1200, { lossless: true }));
    await save('cover/640.webp', await capture(640, 427));   // what frame 0 of the card has to be
    await save('cover/640.png', await capture(640, 427, { lossless: true }));
    return {};
  },
  async frames() {
    const count = card.frames, only = list('only'), wanted = only.length ? only : Array.from({ length: count }, (_, i) => i), times = [];
    if (!(count >= 2 && count <= 153)) throw new Error('A card holds 2 to 153 frames (its pictures stay in memory)');
    canvas.style.width = '640px'; canvas.style.height = '427px'; inspector.resize();
    for (const frame of wanted) {
      const started = performance.now(), t = frame / (count - 1);
      parts?.undo();
      if (card.progress) inspector.setProgress(card.progress(t));
      at = card.pose ? t : null;
      inspector.invalidate();
      await save(`frames/${String(frame).padStart(3, '0')}.webp`, await capture(640, 427));
      if (params.get('hd') === '1') await save(`frames-hd/${String(frame).padStart(3, '0')}.webp`, await capture(1280, 854));
      times.push(performance.now() - started);
    }
    return { frames: wanted.length, medianFrameMilliseconds: times.sort((a, b) => a - b)[times.length >> 1] };
  },
  async lines() {
    await save('lines/beauty-1800.png', await capture(1800, 1200, { lossless: true }));
    await save('lines/beauty-1800.webp', await capture(1800, 1200));
    return depthPasses({ ...last, settings: { ...project.lines, bodies: project.bodies }, save });
  },
  async arrival() {
    await save('arrival/cover-1800.png', await capture(1800, 1200, { lossless: true }));
    return arrivalLayers({ ...last, arrival: { ...project.arrival, bodies: project.bodies }, width: 1800, height: 1200, save });
  },
  // The room's light copy in the model's place, before the cover's camera and light: only to look at.
  async see() {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    await save('see/model.png', await capture(1200, 800, { lossless: true }));
    const { scene } = last, home = last.nodes[0].parent, box = new THREE.Box3();
    scene.updateMatrixWorld(true);
    for (const node of last.nodes) if (node.visible) box.union(new THREE.Box3().setFromObject(node, true));
    box.applyMatrix4(home.matrixWorld.clone().invert());   // the package's own axes, z up
    guest = (await new GLTFLoader().loadAsync(`/__work/exhibit/.codex/room-exhibits-20260925/${key}.glb`)).scene;
    guest.rotation.x = Math.PI / 2; guest.position.set((box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, box.min.z);
    guest.traverse((part) => { if (part.isMesh) part.castShadow = part.receiveShadow = true; });
    guest.updateMatrix(); home.add(guest); scene.updateMatrixWorld(true); inspector.invalidate();
    await save('see/exhibit.png', await capture(1200, 800, { lossless: true }));
    return {};
  },
};

async function run() {
  canvas.style.width = '900px'; canvas.style.height = '600px';
  const loaded = await inspector.selectProject(key);
  if (!loaded) throw new Error(`The model did not open: ${said?.error?.stack || said?.message}`);
  if (card?.progress && !stored) throw new Error('card.mjs uses the stored movement that project.json says is not to be used');
  if (stored) { await loaded.whenMotionReady; if (!inspector.getState().motionReady) throw new Error('The stored motion did not load'); }
  inspector.reset({ camera: true }); inspector.setProgress(0);
  if (loaded.manifest.nodes.length && last?.nodes.some((node) => node.isInstancedMesh)) throw new Error('An InstancedMesh in a package: teach depth.js, arrival.js and exhibit.cjs first');
  const result = await STEPS[step](), state = inspector.getState();
  const gl = document.createElement('canvas').getContext('webgl2'), info = gl.getExtension('WEBGL_debug_renderer_info');
  return { key, step, ...result, camera: state.camera, gpu: gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) };
}
window.__stage = run().then((value) => ({ ok: true, value }), (error) => ({ ok: false, error: String(error.stack || error) }));
