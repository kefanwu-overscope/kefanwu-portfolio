// Shaders made ready without holding up the page (drive). A part that paints a texture once (race-ground.js, race-scenery-ground.js, race-scenery-air.js) makes its material
// and draws at once, and the browser then stands still until the graphics driver has built the shader. warm() lets the same part run first with a stand-in for the
// renderer: nothing is drawn, only what would be drawn is written down; its shaders are built in the background; the real run after it finds them ready.
import * as THREE from 'three';

const QUIET = new Set(['render', 'clear', 'setRenderTarget', 'setViewport', 'setScissor', 'setScissorTest', 'setClearColor', 'setClearAlpha', 'compile', 'copyFramebufferToTexture', 'initTexture']);

// Builds a scene's shaders in the background, as renderer.compileAsync does, but stops asking the moment the play is left: three.js goes on asking after a material that has
// been thrown away meanwhile, and that is an error in the page. (It waits on the very set that compile() has given back; an empty set is a finished one.)
export { compileUntil } from './stage.js';

// run(standIn): the part's own function, called with the stand-in; whatever it returns with dispose() is thrown away. Gives back forget(), to be called when the real run is over.
export async function warm(renderer, run, { patience = 8000 } = {}) {
  const wanted = [], own = {}; let target = null;
  const standIn = new Proxy(renderer, {
    get(real, name) { if (name === 'getRenderTarget') return () => target; if (name === 'setRenderTarget') return (t) => { target = t; }; if (name === 'render') return (scene, camera) => scene.traverse((o) => { if (o.isMesh) wanted.push({ geometry: o.geometry, material: o.material, target, camera, tone: own.toneMapping ?? real.toneMapping }); }); if (QUIET.has(name)) return () => {}; if (name in own) return own[name]; const value = real[name]; return typeof value === 'function' ? value.bind(real) : value; },
    set(real, name, value) { own[name] = value; return true; },
  });
  let result = null; try { result = run(standIn); } catch { return () => {}; } // (a part that wants more from the renderer than the stand-in has is simply made the plain way)
  const before = renderer.getRenderTarget(), tone = renderer.toneMapping, waits = [], held = new Set();
  for (const w of wanted) { if (held.has(w.material)) continue; held.add(w.material); const scene = new THREE.Scene(); scene.add(new THREE.Mesh(w.geometry, w.material)); renderer.setRenderTarget(w.target); renderer.toneMapping = w.tone; try { waits.push(renderer.compileAsync(scene, w.camera)); } catch { /* the real run will say what is wrong */ } }
  renderer.setRenderTarget(before); renderer.toneMapping = tone; await Promise.race([Promise.allSettled(waits), new Promise((yes) => setTimeout(yes, patience))]);
  return () => { for (const m of held) m.dispose(); result?.dispose?.(); for (const w of wanted) w.target?.dispose(); }; // (a target the part had already thrown away was set up again above)
}
