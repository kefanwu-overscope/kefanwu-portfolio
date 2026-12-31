// The bench for the snooker place: table, balls, theatre and launcher under the frame's own renderer settings. No game, no rules.
// snooker-bench.html?view=wide|launcher|table|between|…&balls=start|play|few&small=1&low=1&launcher=0&live=1
// Without live=1 it stands still and waits for window.__bench.shot({ view, t, balls, … }).
import * as THREE from 'three';
import * as shape from '../../play/20270203/snooker-table-data.js';
import { makeSnookerTable } from '../../play/20270203/snooker-table.js';
import { makeSnookerBalls } from '../../play/20270203/snooker-balls.js';
import { makeSnookerArena, VIEWS } from '../../play/20270203/snooker-arena.js';
import { makeView, pose, stand } from '../../play/20270203/pool-view.js';

const Q = new URLSearchParams(location.search), canvas = document.getElementById('stage'), say = document.getElementById('say'), low = Q.get('low') === '1', small = Q.has('small') ? Q.get('small') === '1' : Math.min(innerWidth, innerHeight) < 600, RAD = Math.PI / 180;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true }); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; // (as play/20270203/frame.js)
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, 0.04, 60), things = [], own = (o) => { things.push(o); return o; }, view = makeView({ camera }), took = {}; let clock = performance.now(); const tick = (name) => { const t = performance.now(); took[name] = Math.round(t - clock); clock = t; };
const table = makeSnookerTable({ scene, renderer, own, shape, lowTier: low, small }); tick('table');
const arena = await makeSnookerArena({ scene, renderer, camera, own, shape, table, lowTier: low, small }); tick('arena');
const balls = makeSnookerBalls({ scene, own, uniforms: table.uniforms, shape, theatre: arena.picture, small }); tick('balls');
let launcher = null; if (Q.get('launcher') !== '0') { const [{ createModels }, { makeLauncher }] = await Promise.all([import('../../play/20270203/models.js'), import('../../play/20270203/pool-launcher.js')]); launcher = await makeLauncher({ ctx: { models: createModels({ signal: new AbortController().signal, own }), lowTier: low }, scene, own }); tick('launcher'); }

/* ---------- how the balls lie ---------- */
const R = shape.BALL.radius, S = shape.SPOTS, LAYS = {
  start() { const at = [[0, S[16][0] - 0.06, -0.13]], w = 2 * R + 0.0004; let id = 1; for (let row = 0; row < 5; row++) for (let i = 0; i <= row; i++) at.push([id++, S[20][0] + 2 * R + 0.004 + row * w * Math.sqrt(3) / 2, (i - row / 2) * w]); for (let c = 16; c < 22; c++) at.push([c, ...S[c]]); return at; },
  play() { return [[0, 0.32, -0.21], [1, 0.83, -0.42], [2, 1.02, 0.12], [3, 1.09, 0.07], [4, 1.17, -0.14], [5, 1.31, 0.33], [6, 0.71, 0.27], [7, 1.23, 0.02], [8, 1.56, -0.36], [9, 0.94, 0.61], [10, 1.14, -0.28], [16, ...S[16]], [17, ...S[17]], [18, ...S[18]], [19, ...S[19]], [20, ...S[20]], [21, ...S[21]]]; },
  few() { return [[0, 1.18, -0.44], [16, ...S[16]], [17, ...S[17]], [18, ...S[18]], [19, ...S[19]], [20, ...S[20]], [21, ...S[21]]]; },
};
let lie = []; function lay(name) { lie = LAYS[name](); const there = new Set(lie.map(([id]) => id)); for (let id = 0; id < 22; id++) if (!there.has(id)) balls.set(id, 0, 0, 0, null, false); for (const [id, x, y] of lie) { const a = id * 2.4, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(a, a * 1.7, a * 0.6)); balls.set(id, x, y, R, [q.x, q.y, q.z, q.w]); } balls.done(); }
const cue = () => lie.find(([id]) => id === 0), object = () => ({ start: [S[16][0] + 2, -0.1], play: [1.02, 0.12], few: S[21] })[now.balls] || S[21];
const now = { balls: 'start', aim: null };
function point(aim = null) { const [, x, y] = cue(), to = object(), angle = aim ?? Math.atan2(to[1] - y, to[0] - x); now.aim = angle; launcher?.pose({ x, y, angle, side: 0, up: 0, rack: -20, cue: -15.4, lift: 0, clear: now.away ? 1 : 0, running: 0 }, lie.map(([id, a, b]) => ({ id, x: a, y: b, mode: 0 })), 0); return angle; }

/* ---------- pictures ---------- */
let time = 0; const size = () => { const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio, small ? 2 : 1.5); if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); arena.resize?.(w * ratio, h * ratio); };
function look(name, more = {}) {
  const w = innerWidth, h = innerHeight, tall = h > w, rect = tall ? { x: 0, y: h * 0.12, width: w, height: h * 0.62 } : { x: w * 0.06, y: h * 0.10, width: w * 0.88, height: h * 0.80 }, screen = { fov: more.fov || (tall ? 58 : 40), width: w, height: h, rect }, a = now.aim, [, x, y] = cue();
  const HX = shape.TABLE.halfLength, HY = shape.TABLE.halfWidth; let v;
  if (more.from) v = pose({ from: more.from, to: more.to, fov: more.fov || 40 });
  else if (VIEWS[name]) v = VIEWS[name]({ ...screen, tall, t: more.at ?? time, cue: [x, y], aim: a, to: object() });
  else if (name === 'over') v = stand({ turn: tall ? 0 : Math.PI / 2, lean: 89.9 * RAD, points: [[-HX - 0.12, -HY - 0.12, 0], [HX + 0.12, -HY - 0.12, 0], [-HX - 0.12, HY + 0.12, 0], [HX + 0.12, HY + 0.12, 0]] }, screen);
  else throw new Error(`no view ${name}`);
  view.set(v, { cut: true }); arena.showing({ name, view: v });
}
function draw(dt) { renderer.info.autoReset = false; renderer.info.reset(); arena.render({ renderer, scene, camera, dt }); }
const info = () => ({ triangles: renderer.info.render.triangles, calls: renderer.info.render.calls, ...took });
window.__bench = {
  renderer, scene, camera, arena, table, balls, things, THREE,
  shot(s = {}) { size(); now.away = !!s.away; if (s.balls && s.balls !== now.balls || !lie.length) { now.balls = s.balls || now.balls; lay(now.balls); } point(s.aim ?? null); time = s.t ?? 2; arena.score(s.score || { left: { name: 'You', points: 47, frames: 11 }, right: { name: 'Opponent', points: 32, frames: 12 }, frame: 24, of: 35, best: 0 }); look(s.view || 'wide', s); draw(s.dt ?? 0.016); if (s.settle) for (let i = 0; i < s.settle; i++) draw(0.05); return info(); },
  cost() { const gl = renderer.getContext(), px = new Uint8Array(4), n = 60, t0 = performance.now(); for (let i = 0; i < n; i++) draw(0.016); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return { ms: +((performance.now() - t0) / n).toFixed(2), ...info() }; },
  bad() { const out = []; for (const root of [scene, arena.house, arena.folk]) root.traverse((o) => { for (const [n, a] of Object.entries(o.geometry?.attributes || {})) if (Array.prototype.some.call(a.array, Number.isNaN)) out.push(`${o.name || o.parent?.name} ${n}`); }); return out; },
  end() { for (const o of things.slice().reverse()) o.dispose?.(); return { ...renderer.info.memory }; },
};
if (Q.get('still') !== '1') { let last = performance.now(); lay(Q.get('balls') || 'play'); now.balls = Q.get('balls') || 'play'; point(); size(); addEventListener('resize', size); const name = Q.get('view') || 'wide'; const run = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; time += dt; look(name); draw(dt); say.textContent = `${name}  ${JSON.stringify(info())}`; requestAnimationFrame(run); }; requestAnimationFrame(run); }
window.__bench.ready = true;
