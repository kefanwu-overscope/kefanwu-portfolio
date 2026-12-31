// The bench for the walking: the layout's hall in grey boxes, and a card where a play or a project page would open.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createWalk } from '../../play/20270204/walk/walk.js';
import { readHall, placeOf } from '../../play/20270204/walk/walk-hall.js';
import { findPlay } from '../../play/20270204/shell.js';

const query = new URLSearchParams(location.search), canvas = document.getElementById('lab-canvas'), card = document.getElementById('lab-open'), still = matchMedia('(prefers-reduced-motion: reduce)');
const layout = await (await fetch(query.get('layout') || './hall/layout.json')).json(), hall = readHall(layout, { names: ({ game }) => ({ name: findPlay(game)?.sign, line: findPlay(game)?.line }) });

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(46, 1, 0.05, 60);
renderer.toneMapping = THREE.ACESFilmicToneMapping; scene.background = new THREE.Color(0xd9dde1); scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.55;
const at = (x, y, z = 0) => new THREE.Vector3(x, z, -y), grey = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...more });
const upright = (points, height, material, base = 0) => { const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: height, bevelEnabled: false }), material); mesh.rotation.x = -Math.PI / 2; mesh.position.y = base; scene.add(mesh); return mesh; };
const ground = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(hall.outline.map(([x, y]) => new THREE.Vector2(x, y)))), grey(0x9aa1a8, { roughness: 0.35 })); ground.rotation.x = -Math.PI / 2; scene.add(ground);
const tiles = [], { x0, x1, y0, y1 } = hall.box; for (let x = Math.ceil(x0); x <= x1; x++) tiles.push(at(x, y0, 0.004), at(x, y1, 0.004)); for (let y = Math.ceil(y0); y <= y1; y++) tiles.push(at(x0, y, 0.004), at(x1, y, 0.004)); scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tiles), new THREE.LineBasicMaterial({ color: 0x7e868e })));
for (const { ax, ay, bx, by, long } of hall.walls) { const wall = new THREE.Mesh(new THREE.PlaneGeometry(long, hall.height), grey(0xc3c9cf, { side: THREE.DoubleSide })); wall.position.copy(at((ax + bx) / 2, (ay + by) / 2, hall.height / 2)); wall.rotation.y = Math.atan2(by - ay, bx - ax); scene.add(wall); }
const colours = { game: 0xf4f5f6, display: 0x8792a0, resume: 0xb8483a, other: 0x6f7881 };
for (const solid of hall.solids) { const place = hall.places.find((p) => p.id === solid.id); upright(solid.points, solid.height, grey(colours[place?.kind || 'other'])); } for (const rise of hall.steps) upright(rise.points, rise.height, grey(0x7b848d));
for (const place of hall.places) { // the name on the side one stands at, and the play spot on the floor
  const pen = document.createElement('canvas').getContext('2d'); pen.canvas.width = 1024; pen.canvas.height = 160; pen.fillStyle = '#14181c'; pen.fillRect(0, 0, 1024, 160); let size = 104; do pen.font = `700 ${size}px Inter, sans-serif`; while (pen.measureText(place.name).width > 960 && (size -= 6)); pen.fillStyle = '#fff'; pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillText(place.name, 512, 84);
  const map = new THREE.CanvasTexture(pen.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.235), new THREE.MeshBasicMaterial({ map, toneMapped: false })), item = layout.items.find((one) => one.id === place.id), turn = (item.box?.turn ?? item.turn ?? 0) * Math.PI / 180, deep = (item.box?.depth ?? 1) / 2 + 0.02;
  sign.position.copy(at(place.middle.x + Math.sin(turn) * deep, place.middle.y - Math.cos(turn) * deep, Math.min(place.height - 0.2, 2.25))); sign.rotation.y = turn; scene.add(sign);
  const spot = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 40), new THREE.MeshBasicMaterial({ color: 0xffb64d })), free = place.board || place.stand; spot.rotation.x = -Math.PI / 2; spot.position.copy(at(free.x, free.y, 0.006)); scene.add(spot);
}
const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(6, 12, 4); scene.add(sun);

// Leaving a play: the card's Back, Escape. The visitor stands where the play began.
let opened = null; const back = () => { if (!opened) return; card.hidden = true; opened = null; walk.back(); canvas.focus({ preventScroll: true }); };
function open(place) { opened = place; walk.hold('play'); document.getElementById('lab-title').textContent = place.name; document.getElementById('lab-line').textContent = place.kind === 'game' ? 'Here the play opens.' : 'Here the page opens.'; card.hidden = false; card.querySelector('button').focus({ preventScroll: true }); }
card.querySelector('button').addEventListener('click', back); addEventListener('keydown', (event) => { if (event.key === 'Escape' && opened) back(); });
const [x, y, yaw = 0] = (query.get('at') || '').split(',').map(Number), walk = createWalk({ hall, camera, surface: canvas, reduced: () => still.matches, onOpen: open, at: query.get('at') ? { x, y, yaw } : null });

function size() { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); walk.resize(innerWidth, innerHeight); } addEventListener('resize', size); size();
let last = null, pictures = 0; const gaps = []; renderer.setAnimationLoop((now) => { const seconds = last === null ? 0 : (now - last) / 1000; if (last !== null) { gaps.push(now - last); if (gaps.length > 600) gaps.shift(); } last = now; if (walk.update(seconds)) { renderer.render(scene, camera); pictures++; } });
window.__exp = { THREE, scene, camera, renderer, walk: Object.defineProperties(walk.hooks, { pictures: { get: () => pictures }, open: { get: () => opened?.id || null }, gaps: { get: () => [...gaps] }, draw: { value: () => renderer.render(scene, camera) } }) };
if (query.get('play')) { const place = placeOf(hall, query.get('play')); if (place) { await walk.go(place.id, { cut: true }); open(place); } }
