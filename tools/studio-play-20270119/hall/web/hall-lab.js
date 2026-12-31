// The bench of the hall's picture: one canvas, the walking, the approved picture beside or over it, and numbers. Addresses: hall-lab.html.
import * as THREE from 'three';
import { createHall } from '../../../../play/20270203/hall/hall-scene.js';
import { standInManifest, toThree } from '../../../../play/20270203/hall/hall-manifest.js';

// at=x,y,turn,height,eye: x across and y into the hall in metres, turn in degrees to the right, height of what one looks at (5 m off), height of the eye.
function somewhere(x, y, turn = 0, height = 1.5, eye = 1.65) { const a = turn * Math.PI / 180; return { ...layout.cameras[innerWidth < innerHeight ? 'phone' : 'wide'], position: [x, y, eye], target: [x + 5 * Math.sin(a), y + 5 * Math.cos(a), height] }; }
const query = new URLSearchParams(location.search), canvas = document.getElementById('hall-canvas'), approved = document.getElementById('approved'), numbers = document.getElementById('numbers'), wait = document.getElementById('wait');
const layout = await (await fetch('../layout.json')).json(), spot = query.get('at')?.split(',').map(Number), view = spot ? somewhere(...spot) : layout.cameras[query.get('camera')] || null, over = query.get('over') || '', flag = (name, or) => (query.has(name) ? query.get(name) !== '0' : or);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }), camera = new THREE.PerspectiveCamera(46, 1, 0.06, 60); renderer.setClearColor(0x0d1014, 1);
const place = () => { if (!view) return; camera.position.set(...toThree(view.position)); camera.up.set(0, 1, 0); camera.lookAt(...toThree(view.target)); camera.updateMatrixWorld(); };
let walk = null; place();

const options = { renderer, camera, base: '../../../../assets/play/20270203/hall/', level: query.has('level') ? Number(query.get('level')) : null, mirror: flag('mirror', true), models: flag('models', true), still: flag('still', true), ...(query.has('phone') ? { phone: flag('phone', true) } : {}), ...(flag('boxes', false) ? { manifest: standInManifest(layout) } : {}) };
// The walk begins where the approved picture was taken: another place for an upright window.
function beginning() { const { position: [x, y, z], target } = layout.cameras[innerWidth < innerHeight ? 'phone' : 'wide'], [dx, dy] = [target[0] - x, target[1] - y]; return { x, y, yaw: Math.atan2(-dx, dy), pitch: Math.atan2(target[2] - z, Math.hypot(dx, dy)) }; }
async function open() {
  const walks = flag('walk', !view); if (walks && !walk) { const { position, target } = layout.cameras[innerWidth < innerHeight ? 'phone' : 'wide']; camera.position.set(...toThree(position)); camera.lookAt(...toThree(target)); camera.updateMatrixWorld(); }
  size(); const hall = await createHall(options); if (globalThis.__hall) __hall.started = hall; hall.resize(...area()); await hall.first;
  // The walk, its signs and their letters come after the first picture: 75 KB nobody can use before it.
  if (walks && !walk) { const [{ createWalk }, { readHall }] = await Promise.all([import('../../../../play/20270203/walk/walk.js'), import('../../../../play/20270203/walk/walk-hall.js')]); walk = createWalk({ hall: readHall(layout), camera, surface: canvas, at: beginning(), onOpen: () => walk.back() }); size(); }
  return hall;
}
// Beside: the canvas takes the left half, the picture the right one, both in the picture's own shape.
const area = () => [canvas.clientWidth, canvas.clientHeight];
function size() { // before the walk is here the camera has the walk's field of view already (`lens` in walk-core.js)
  let [w, h] = [innerWidth, innerHeight]; const shape = view ? view.size[0] / view.size[1] : w / h, halves = over === 'beside'; if (view && over) { if (halves) w /= 2; if (w / h > shape) w = h * shape; else h = w / shape; }
  canvas.style.width = `${w}px`; canvas.style.height = `${h}px`; camera.aspect = w / h; if (view) camera.fov = w / h >= shape ? view.down : 2 * Math.atan(Math.tan(view.across * Math.PI / 360) / (w / h)) * 180 / Math.PI; else if (!walk) camera.fov = Math.min(74, Math.max(45, 2 * Math.atan(Math.tan(68 * Math.PI / 360) / (w / h)) * 180 / Math.PI)); camera.updateProjectionMatrix(); walk?.resize(w, h); place();
  if (view && over) { approved.hidden = false; approved.src ||= query.get('picture') || `/pictures/halls/${view.picture}`; approved.style.cssText = `width:${w}px;height:${h}px;top:0;left:${halves ? w : 0}px;${over === 'on' ? `opacity:${query.get('mix') || 0.5}` : over === 'diff' ? 'mix-blend-mode:difference' : over === 'split' ? 'clip-path:inset(0 0 0 50%)' : ''}`; }
}
addEventListener('resize', () => { size(); lab.hall?.resize(...area()); });

// What the graphics card itself needs for a frame, where the browser tells (Chrome on a computer does).
const gl = renderer.getContext(), clock = gl.getExtension('EXT_disjoint_timer_query_webgl2'), asked = [];
function timed(run) { if (!lab.timing || !clock) return run(); const query = gl.createQuery(); gl.beginQuery(clock.TIME_ELAPSED_EXT, query); run(); gl.endQuery(clock.TIME_ELAPSED_EXT); asked.push(query); while (asked.length && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) { const one = asked.shift(); if (!gl.getParameter(clock.GPU_DISJOINT_EXT)) lab.gpu.push(gl.getQueryParameter(one, gl.QUERY_RESULT) / 1e6); gl.deleteQuery(one); } }

// drive(seconds): a test moves the camera itself. again(): the hall goes and comes back, as after a game.
const lab = window.__hall = { THREE, renderer, camera, layout, hall: null, gaps: [], cpu: [], gpu: [], timing: false, drive: null, walk: null, close() { lab.hall?.dispose(); lab.hall = null; }, async again() { lab.close(); lab.started = null; lab.hall = await open(); } };
if (query.get('numbers') === '1') numbers.hidden = false;
lab.hall = await open(); lab.walk = walk; wait.classList.add('is-done'); document.documentElement.dataset.ready = 'yes';
let last = performance.now(), told = 0;
renderer.setAnimationLoop((now) => {
  const seconds = Math.min(0.25, Math.max(0, (now - last) / 1000)); lab.gaps.push(now - last); if (lab.gaps.length > 4000) lab.gaps.shift(); last = now; if (!lab.hall) return;
  const from = performance.now(); if (lab.drive) lab.drive(seconds); else walk?.update(seconds); timed(() => lab.hall.frame(seconds)); lab.cpu.push(performance.now() - from); if (lab.cpu.length > 4000) lab.cpu.shift();
  if (!numbers.hidden && now - told > 500) { told = now; const { render } = renderer.info, middle = [...lab.gaps.slice(-60)].sort((a, b) => a - b)[30] || 0; numbers.textContent = `level ${lab.hall.level}   ${(1000 / middle).toFixed(0)} frames a second\n${render.triangles.toLocaleString('en')} triangles   ${render.calls} drawings\n${lab.hall.settled ? 'all here' : `${lab.hall.queue} files to come`}`; }
});
