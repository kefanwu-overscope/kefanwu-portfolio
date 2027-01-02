import * as THREE from 'three';
import { createStudioInspector } from '/studio-inspector.js';
import { createParts } from '/__home/page/parts.js';
import { createDump, partPicture } from './dump.js';
// One project's model as the homepage's covers and cards open it (tools/home-models-20261224/page/stage.js, same settings), in any number of states.
// ?key=steering &manifest=assets/... &size=1800x1200 &states=[{"label":"cover"},{"label":"f030","progress":0.25},{"label":"c010","card":"card","at":0.07}]
const params = new URLSearchParams(location.search), key = params.get('key'), [width, height] = params.get('size').split('x').map(Number), states = JSON.parse(params.get('states')), set = params.get('set');
const canvas = document.querySelector('canvas'), project = await (await fetch(`/__home/projects/${key}/project.json`)).json();
const cards = new Map(); for (const { card } of states) if (card && !cards.has(card)) cards.set(card, (await import(`/__home/projects/${key}/${card}.mjs`)).default);
const stored = project.package.storedMotion !== false && states.some((s) => s.progress !== undefined || cards.get(s.card)?.progress);
let parts = null, now = null, said = null, last = null;
const posed = [...cards.values()].some((c) => c.pose), cut = [...cards.values()].find((c) => c.cut)?.cut;
const inspector = createStudioInspector({
  canvas, transparentBackground: false, backgroundColor: 0xffffff, quality: 'high', manifestUrl: () => `/${params.get('manifest') || project.package.manifest}`,
  derivativeFrames: project.cover?.derivativeFrames === true, onStatus: (s) => { said = s; }, afterRender: (f) => { last = { ...f, canvas }; }, sourceMotion: stored, batchParts: false,
  ...(posed ? { beforeRender({ nodes, manifest, renderer }) { if (!now) return false; parts ??= createParts(nodes, manifest, cut); parts.pose(...now); renderer.shadowMap.needsUpdate = true; return false; } } : {}),
});
const save = async (name, data) => { if (!(await fetch(`/__save/${name}`, { method: 'POST', body: data })).ok) throw new Error(name); };
const draw = () => new Promise((resolve, reject) => { inspector.invalidate(); requestAnimationFrame(() => { try { resolve(); } catch (e) { reject(e); } }); });
async function picture(name) {
  const out = document.createElement('canvas'), flat = out.getContext('2d', { alpha: false }); out.width = width; out.height = height;
  inspector.resize(); await new Promise((resolve) => requestAnimationFrame(() => { flat.fillStyle = '#fff'; flat.fillRect(0, 0, width, height); flat.drawImage(canvas, 0, 0, width, height); resolve(); }));
  await save(name, await new Promise((r) => out.toBlob(r, 'image/png')));
}
async function run() {
  const loaded = await inspector.selectProject(key); if (!loaded) throw new Error(`The model did not open: ${said?.error?.stack || said?.message}`);
  if (stored) await loaded.whenMotionReady;
  inspector.reset({ camera: true }); inspector.setProgress(0);
  canvas.style.width = `${width}px`; canvas.style.height = `${height}px`; inspector.resize();
  const dump = createDump();
  for (const state of states) {
    parts?.undo(); const card = cards.get(state.card);
    if (card?.progress) inspector.setProgress(card.progress(state.at)); else if (state.progress !== undefined) inspector.setProgress(state.progress);
    now = card?.pose ? [card, state.at] : null;
    await draw(); await picture(`${set}/${state.label}.today.png`);
    dump.frame(state.label, last);
    if (state.ids !== false) await save(`${set}/${state.label}.parts.bin`, new Blob([partPicture(THREE, last, dump.last(), width, height)]));
  }
  const { glb, table } = dump.files({ key, set, commit: '22fa3a59', manifest: params.get('manifest') || project.package.manifest, mode: 'homepage', size: [width, height], toneMapping: 'ACESFilmic, exposure 1.05' });
  await save(`${set}/model.glb`, glb); await save(`${set}/model.json`, table);
  return { frames: states.length };
}
window.__done = run().then((value) => ({ ok: true, value }), (error) => ({ ok: false, error: String(error.stack || error) }));
