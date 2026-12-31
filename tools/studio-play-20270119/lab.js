// The bench: the plays without the room's 6,000 lines around them. It is also the smallest complete host (README, "What the room gives").
//   lab.html                     the list
//   lab.html?play=pool           opens one at once, as experience.html?play=pool will
//   &room=0                      no stand-in room at all (a stage play must not need one)
//   &reduced=1                   as with reduced motion     &low=1  as on a phone     &seed=7  the same start every time
//   &mode=free                   that game of the play        &go=1   past the start screen and the lamps at once
//   &project=none                keeps "Open project" on this page (it is only logged)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { PLAYS, createPlayGate, requestedPlay, findPlay } from '../../play/20270204/shell.js';
import { createModels } from '../../play/20270204/models.js';
import { ROOM_EXHIBITS } from '../../experience-exhibits.js?v=guard-20270120';

const query = new URLSearchParams(location.search), canvas = document.querySelector('#lab-canvas'), list = document.querySelector('#lab-list');
const EXAMPLES = [
  { key: 'example', project: 'brakeSim', kind: 'stage', title: 'Hold it in the air', sign: 'Float', line: 'Hold Blow and keep the ball in the band for five seconds.', sound: 'studio', approach: null, module: '../../tools/studio-play-20270119/example/example.js' },
  { key: 'room-example', exhibit: 'materialTest', project: 'materialTest', kind: 'room', title: 'Turn it round', sign: 'Turn', line: 'Turn the exhibit and leave three marks on the floor.', sound: 'studio', approach: null, module: '../../tools/studio-play-20270119/example/room-example.js' },
  { key: 'missing', project: 'pool', kind: 'stage', title: 'Not there', sign: 'Empty', line: 'This one shows what a visitor sees when a play cannot be fetched.', sound: 'studio', approach: null, module: '../../tools/studio-play-20270119/example/not-there.js' },
];
const plays = [...PLAYS, ...EXAMPLES], wanted = requestedPlay(location.search, plays);

/* ---------- the renderer, as the room makes it ---------- */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.info.autoReset = false; renderer.transmissionResolutionScale = 0.75; renderer.debug.checkShaderErrors = true;
const lowTier = query.has('low') ? query.get('low') !== '0' : matchMedia('(pointer: coarse)').matches || innerWidth < 820;
const ratioFor = (w, h) => Math.min(window.devicePixelRatio || 1, lowTier ? 1.5 : 2.2, Math.sqrt((lowTier ? 3e6 : 10e6) / Math.max(1, w * h)));
const size = () => { renderer.setPixelRatio(ratioFor(innerWidth, innerHeight)); renderer.setSize(innerWidth, innerHeight, false); };
size();

/* ---------- a stand-in room: the real sizes and places, plain surfaces ---------- */
const X = [-0.73, 0, 0.73], ROWS = [1.68, 1.2, 0.72], Z2 = [-0.45, 0.25], quarter = Math.PI / 2; // (as the cabinets of the old room stood)
const PLACES = {
  carbonSeat: { size: 0.30, axis: 'y', at: [X[0], ROWS[0], -1.08] }, scanner: { size: 0.40, axis: 'x', at: [X[2], ROWS[0], -1.08] }, steering: { size: 0.32, axis: 'y', at: [X[1], ROWS[1], -1.08] },
  brakeSim: { size: 0.28, axis: 'y', at: [X[2], ROWS[1], -1.08] }, materialTest: { size: 0.38, axis: 'y', at: [X[0], ROWS[2], -1.08] }, vineRobot: { size: 0.36, axis: 'y', at: [X[2], ROWS[2], -1.08] },
  pool: { size: 0.52, axis: 'z', at: [2.24, ROWS[1], Z2[1]], yaw: -quarter + 0.16, fit: [0.34, 0.40, 0.58] }, telecaster: { size: 0.38, axis: 'y', at: [2.24, ROWS[2], Z2[0]], yaw: 0.35, rotZ: quarter, fit: [0.34, 0.40, 0.58] },
  lineFollower: { size: 0.40, axis: 'z', at: [2.24, ROWS[2], Z2[1]], yaw: -0.25, fit: [0.34, 0.40, 0.58] }, education: { size: 0.38, axis: 'z', at: [-2.07, 0.781, -0.10], yaw: quarter, fit: [0.24, 0.22, 0.40] },
};
async function buildRoom() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 40), controls = new OrbitControls(camera, canvas);
  scene.background = new THREE.Color(0x0b0c0e);
  const upright = innerHeight > innerWidth; camera.position.set(...(upright ? [1.2, 1.7, 2.2] : [1.55, 1.58, 2.6])); controls.target.set(...(upright ? [0.2, 1, -0.6] : [0, 1.08, -0.1])); controls.minDistance = 1.4; controls.enableDamping = true;
  if (upright) camera.fov = 63; camera.updateProjectionMatrix(); controls.update();
  const maker = new THREE.PMREMGenerator(renderer), env = new RoomEnvironment(); scene.environment = maker.fromScene(env, 0.04).texture; scene.environmentIntensity = 0.3; env.dispose(); maker.dispose();
  const hemi = new THREE.HemisphereLight(0x4e5766, 0x14161a, 0.95), key = new THREE.DirectionalLight(0xeef2f8, 1.35), fill = new THREE.DirectionalLight(0xa8bfdd, 0.3);
  key.position.set(2.6, 4.6, 2.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { near: 0.5, far: 20, left: -4, right: 4, top: 4, bottom: -4 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; fill.position.set(-3, 2.2, 3); scene.add(hemi, key, fill);
  for (const x of [-0.7, 0, 0.7]) { const spot = new THREE.SpotLight(0xe8ecf4, 0.9, 6, 0.56, 1, 1.6); spot.position.set(x, 2.55, 0.45); spot.target.position.set(x, 1, -1.12); scene.add(spot, spot.target); }
  const plain = (color, roughness = 0.8) => new THREE.MeshStandardMaterial({ color, roughness });
  const slab = (w, h, d, material, x, y, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material); mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh); return mesh; };
  const wall = plain(0x5c5f63), floor = plain(0x4a4744, 0.6), shelf = plain(0x8a8d90, 0.5);
  slab(5.2, 0.05, 5.2, floor, 0, -0.025, 1.0); slab(5.2, 3.4, 0.05, wall, 0, 1.7, -1.575); slab(0.05, 3.4, 5.2, wall, -2.625, 1.7, 1.0); slab(0.05, 3.4, 5.2, wall, 2.625, 1.7, 1.0);
  for (const y of ROWS) { slab(2.2, 0.018, 0.42, shelf, 0, y - 0.009, -1.12); slab(0.36, 0.018, 1.5, shelf, 2.26, y - 0.009, -0.1); }
  slab(0.7, 0.05, 1.9, shelf, -2.1, 0.756, 0);
  const cart = slab(0.6, 0.8, 0.45, plain(0x3a3d41), 1.62, 0.4, -1.14); cart.rotation.y = 0.35;
  const exhibits = { weldingCart: { root: cart, box: new THREE.Box3().setFromObject(cart) } }, models = createModels({ signal: new AbortController().signal, own: (x) => x });
  // only the exhibit that is wanted, or all of them for the list
  const keys = Object.keys(PLACES).filter((one) => !wanted || one === findPlay(wanted, plays).exhibit);
  await Promise.all(keys.map(async (name) => {
    const place = PLACES[name], { root } = await models.room(name), measure = () => { root.updateWorldMatrix(true, true); return new THREE.Box3().setFromObject(root); }, limit = place.fit || [0.60, 0.40, 0.40];
    root.rotation.order = place.rotZ ? 'YXZ' : 'XYZ'; root.rotation.y = place.yaw ?? ROOM_EXHIBITS[name].frontYaw; if (place.rotZ) root.rotation.z = place.rotZ;
    let extent = measure().getSize(new THREE.Vector3()); root.scale.multiplyScalar(place.size / extent[place.axis]);
    extent = measure().getSize(new THREE.Vector3()); root.scale.multiplyScalar(Math.min(1, limit[0] / extent.x, limit[1] / extent.y, limit[2] / extent.z));
    const box = measure(), middle = box.getCenter(new THREE.Vector3()); root.position.x += place.at[0] - middle.x; root.position.z += place.at[2] - middle.z; root.position.y += place.at[1] - box.min.y;
    scene.add(root); exhibits[name] = { root, box: measure() };
  }));
  return { scene, camera, controls, floorY: 0, lights: { hemi, key, fill }, exhibits };
}

/* ---------- the host ---------- */
const room = query.get('room') === '0' ? null : await buildRoom();
let shadows = true, before = null, soundOn = false;
function paint() { if (!room) return; if (shadows) { renderer.shadowMap.needsUpdate = true; shadows = false; } renderer.info.reset(); renderer.render(room.scene, room.camera); }
function roomFrame(now) { before?.(now); if (!before) room?.controls.update(); paint(); }
const host = {
  renderer, canvas, root: document.body, lowTier, pixelRatio: ratioFor, reducedMotion: () => query.has('reduced') || matchMedia('(prefers-reduced-motion: reduce)').matches,
  room: room && { scene: room.scene, camera: room.camera, controls: room.controls, floorY: 0, lights: room.lights, exhibit: (name) => room.exhibits[name] || null, changed() { shadows = true; }, moving() { shadows = true; } },
  sound: { on: () => soundOn, set(on) { soundOn = on; } },
  loop(owner, frame = null) { before = owner === 'room' ? frame : null; renderer.setAnimationLoop(owner === 'play' ? frame : owner === 'room' ? roomFrame : null); },
  draw() { paint(); },
  openProject(key) { window.__lab.project = key; if (query.get('project') !== 'none') location.href = `../../project-3d.html?project=${key}`; },
  unavailable(play, error) { console.error('[lab] the frame did not load', error); },
  enter() { list.hidden = true; }, leave() { list.hidden = false; if (!room) host.loop('none'); },
};
const gate = createPlayGate(host, { plays });
window.__lab = { host, room, renderer, THREE, project: null, get play() { return gate.hooks; } };
window.__exp = Object.defineProperty({ THREE, renderer, scene: room?.scene, camera: room?.camera }, 'play', { get: () => gate.hooks });
addEventListener('resize', () => { if (gate.hooks.view === 'stage') return; size(); if (room) { room.camera.aspect = innerWidth / innerHeight; room.camera.updateProjectionMatrix(); } });

for (const play of plays) { const button = document.createElement('button'); button.type = 'button'; button.textContent = `${play.title} (${play.key}, ${play.kind})`; button.addEventListener('click', () => gate.open(play.key)); list.append(button); }
host.loop(room ? 'room' : 'none');
const seed = query.has('seed') ? { seed: Number(query.get('seed')) } : {};
window.__lab.ready = wanted ? gate.open(wanted, { direct: true, ...seed }).then((there) => { if (there && query.get('go') === '1') gate.hooks.start(); return there; }) : Promise.resolve(true);
