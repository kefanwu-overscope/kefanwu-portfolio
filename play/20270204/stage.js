// Light, framing and looking round, for a stage of a play's own and for the room.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Builds a scene's shaders in the background, as renderer.compileAsync does, but stops asking the moment the play is left: three.js goes on asking after a material that has
// been thrown away meanwhile, for ever.
export function compileUntil(renderer, signal, scene, camera, target = null) {
  if (signal.aborted) return Promise.resolve(); const { compile, shadowMap } = renderer, { enabled, type } = shadowMap; let waiting = null, built; renderer.compile = (...given) => (waiting = compile.apply(renderer, given));
  // (every stage is drawn with shadows, but while a game is being made the renderer still stands as the hall left it: a shader built for that is built once more in the first picture, and the page stands still for it)
  shadowMap.enabled = true; shadowMap.type = THREE.PCFShadowMap;
  try { built = renderer.compileAsync(scene, camera, target); } finally { renderer.compile = compile; shadowMap.enabled = enabled; shadowMap.type = type; }
  const stop = () => waiting?.clear(); signal.addEventListener('abort', stop, { once: true }); return built.finally(() => signal.removeEventListener('abort', stop));
}

const RAD = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0);
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

/* ---------- light ---------- */

// The light the project pages show the models in (studio-inspector.js): an image-based room, a key with a soft shadow, a fill.
// The published finishes were matched to photographs in it, so a stage starts from the same numbers.
// environment: 'studio', a texture (the room's own: ctx.room.scene.environment), or null. center and radius: what the shadow covers.
export function lightStage({ scene, renderer, own, lowTier = false, environment = 'studio', environmentIntensity = 0.65, key = 2.5, fill = 1.3, hemisphere = 1,
  from = [4, 6, 5], center = [0, 0, 0], radius = 2, shadows = true, shadowSize = lowTier ? 1024 : 2048 } = {}) {
  if (environment === 'studio') {
    const room = new RoomEnvironment(), maker = new THREE.PMREMGenerator(renderer);
    const made = own(maker.fromScene(room, 0.04));
    scene.environment = made.texture; room.dispose(); maker.dispose();
  } else if (environment) scene.environment = environment;
  scene.environmentIntensity = environmentIntensity;
  const sky = new THREE.HemisphereLight(0xffffff, 0x737373, hemisphere), sun = new THREE.DirectionalLight(0xffffff, key), back = new THREE.DirectionalLight(0xffffff, fill);
  const way = new THREE.Vector3().fromArray(from).normalize();
  sun.castShadow = shadows; sun.shadow.mapSize.set(shadowSize, shadowSize);
  scene.add(sky, sun, sun.target, back, back.target);
  const light = { key: sun, fill: back, hemisphere: sky,
    // moves the key and its shadow to what is looked at; the direction stays. Steps of one shadow pixel, so an edge does not crawl.
    follow(at, size = radius) {
      radius = size;
      const middle = Array.isArray(at) ? new THREE.Vector3().fromArray(at) : at.clone(), pixel = 2 * size / shadowSize;
      const right = new THREE.Vector3().crossVectors(UP, way).normalize(), up = new THREE.Vector3().crossVectors(way, right), step = (along) => Math.round(middle.dot(along) / pixel) * pixel;
      const point = new THREE.Vector3().addScaledVector(right, step(right)).addScaledVector(up, step(up)).addScaledVector(way, middle.dot(way));
      sun.target.position.copy(point); sun.position.copy(point).addScaledVector(way, size * 3);
      back.target.position.copy(point); back.position.copy(point).add(new THREE.Vector3(-5, 2, -3).normalize().multiplyScalar(size * 3));
      const cam = sun.shadow.camera;
      if (cam.right !== size) { cam.left = cam.bottom = -size; cam.right = cam.top = size; cam.near = size * 0.2; cam.far = size * 6; cam.updateProjectionMatrix(); sun.shadow.bias = -0.0004; sun.shadow.normalBias = pixel * 1.4; }
      sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); back.updateMatrixWorld(); back.target.updateMatrixWorld();
    } };
  light.follow(center, radius);
  return light;
}

/* ---------- framing ---------- */

// A view: what is looked at (center), from where (yaw and pitch in degrees: 0, 0 is level, from +z), how far, and how far off the middle of
// the picture the subject stands (shift, -1 to 1: the free part between the controls is rarely the middle).
export function cameraAt({ center, yaw = 0, pitch = 0, distance = 1, shift = [0, 0] }, { fov, aspect }) {
  const cos = Math.cos(pitch * RAD), way = new THREE.Vector3(Math.sin(yaw * RAD) * cos, Math.sin(pitch * RAD), Math.cos(yaw * RAD) * cos);
  const right = new THREE.Vector3().crossVectors(UP, way).normalize(), up = new THREE.Vector3().crossVectors(way, right), tall = Math.tan(fov * RAD / 2) * distance;
  const target = center.clone().addScaledVector(right, -shift[0] * tall * aspect).addScaledVector(up, -shift[1] * tall);
  return { position: target.clone().addScaledVector(way, distance), target };
}

// The view that shows a box as large as fits in part of the picture. rects: the free parts in pixels (hud.spaces()), of which the one that
// shows it largest is taken, a little in favour of the middle; or rect, one of your own. fill: the share of it the box takes.
export function fitView({ rects = [], rect = null, ...rest }) {
  let best = null, least = Infinity;
  for (const one of rect ? [rect] : rects.length ? rects : [{ x: 0, y: 0, width: rest.width, height: rest.height }]) {
    const view = fitOne({ ...rest, rect: one }), cost = view.distance * (1 + 0.45 * Math.abs(view.shift[0]) + 0.15 * Math.abs(view.shift[1]));
    if (cost < least) { least = cost; best = view; }
  }
  return best;
}
function fitOne({ box, yaw = 0, pitch = 12, fill = 0.86, fov, width, height, rect, least = 0 }) {
  const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), aspect = width / height;
  const cos = Math.cos(pitch * RAD), way = new THREE.Vector3(Math.sin(yaw * RAD) * cos, Math.sin(pitch * RAD), Math.cos(yaw * RAD) * cos);
  const right = new THREE.Vector3().crossVectors(UP, way).normalize(), up = new THREE.Vector3().crossVectors(way, right);
  const tall = Math.tan(fov * RAD / 2), wide = tall * aspect, point = new THREE.Vector3();
  let distance = least;
  for (let i = 0; i < 8; i++) {
    point.set((i & 1 ? 0.5 : -0.5) * size.x, (i & 2 ? 0.5 : -0.5) * size.y, (i & 4 ? 0.5 : -0.5) * size.z);
    distance = Math.max(distance, point.dot(way) + Math.max(Math.abs(point.dot(right)) / (wide * fill * rect.width / width), Math.abs(point.dot(up)) / (tall * fill * rect.height / height)));
  }
  return { center, yaw, pitch, distance, shift: [(rect.x + rect.width / 2) / width * 2 - 1, 1 - (rect.y + rect.height / 2) / height * 2] };
}

/* ---------- looking round ---------- */

// Drag to look round within limits, wheel or two fingers to come nearer. A pointer the play has claimed is left alone.
// view: as above. yaw, pitch: [least, most] in degrees. zoom: how near and how far, as shares of the view's own distance, so it still holds
// after orbit.set(another view) on another screen. speed: degrees a pixel. keys: true lets the arrow keys turn it.
export function createOrbit({ camera, input, view, yaw = [-180, 180], pitch = [2, 80], zoom = [0.6, 1.6], speed = 0.28, wheel = true, keys = false, damping = 9 }) {
  const wanted = { ...view, shift: [...view.shift || [0, 0]], center: view.center.clone() }, now = { ...wanted, center: wanted.center.clone(), shift: [...wanted.shift] };
  const mine = new Map(), off = [];
  let apart = 0, enabled = true, still = false, base = view.distance, share = 1;
  const limit = () => { wanted.yaw = clamp(wanted.yaw, ...yaw); wanted.pitch = clamp(wanted.pitch, ...pitch); share = clamp(share, ...zoom); wanted.distance = base * share; still = false; };
  const spread = () => { const [a, b] = [...mine.values()]; return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0; };
  off.push(input.on('move', (pointer) => {
    if (!enabled || !pointer.owner && pointer.travel < 5 || !(pointer.owner === 'orbit' || pointer.claim('orbit'))) return;
    const last = mine.get(pointer.id) || { x: pointer.startX, y: pointer.startY }, dx = pointer.x - last.x, dy = pointer.y - last.y;
    mine.set(pointer.id, { x: pointer.x, y: pointer.y });
    if (mine.size === 1) { wanted.yaw -= dx * speed; wanted.pitch += dy * speed; }
    else { const next = spread(); if (apart > 0 && next > 0) share *= apart / next; apart = next; }
    limit();
  }), input.on('up', (pointer) => { mine.delete(pointer.id); apart = 0; }));
  if (wheel) off.push(input.on('wheel', ({ notches }) => { if (enabled) { share *= 1.12 ** notches; limit(); } }));
  const orbit = {
    view: now, wanted,
    get enabled() { return enabled; }, set enabled(value) { enabled = value; if (!value) mine.clear(); },
    // new wishes, reached softly; cut: at once
    set(next, { cut = false } = {}) { const { center, shift, distance, ...rest } = next; Object.assign(wanted, rest); if (distance) base = distance; if (center) wanted.center.copy(center); if (shift) wanted.shift = [...shift]; limit(); if (cut) orbit.update(1e3); },
    update(dt) {
      if (keys && enabled) { const a = input.axis('ArrowLeft', 'ArrowRight'), b = input.axis('ArrowDown', 'ArrowUp'); if (a || b) { wanted.yaw += a * 70 * dt; wanted.pitch += b * 50 * dt; limit(); } }
      if (still) return;
      const k = 1 - Math.exp(-damping * dt);
      let rest = 0;
      for (const name of ['yaw', 'pitch', 'distance']) { const way = wanted[name] - now[name]; now[name] += way * k; rest = Math.max(rest, Math.abs(way) / (name === 'distance' ? Math.max(1e-6, now.distance) * 0.01 : 1)); }
      for (const i of [0, 1]) now.shift[i] += (wanted.shift[i] - now.shift[i]) * k;
      rest = Math.max(rest, now.center.distanceTo(wanted.center) / Math.max(1e-6, now.distance) * 100);
      now.center.lerp(wanted.center, k);
      if (rest < 0.002) { Object.assign(now, { yaw: wanted.yaw, pitch: wanted.pitch, distance: wanted.distance, shift: [...wanted.shift] }); now.center.copy(wanted.center); still = true; }
      orbit.place();
    },
    place() { const { position, target } = cameraAt(now, camera); camera.position.copy(position); camera.lookAt(target); camera.updateMatrixWorld(); },
    dispose() { for (const undo of off.splice(0)) undo(); mine.clear(); },
  };
  limit(); orbit.update(1e3);
  return orbit;
}

/* ---------- pointing ---------- */
const ray = new THREE.Raycaster(), spot = new THREE.Vector2();
export function rayFrom(pointer, camera) { camera.updateMatrixWorld(); ray.setFromCamera(spot.set(pointer.nx, pointer.ny), camera); return ray; }
// the hits under a pointer, nearest first; the place where it meets a plane ({ normal, constant }), or null
export const pickAt = (pointer, camera, objects) => rayFrom(pointer, camera).intersectObjects([objects].flat(), true);
export const planeAt = (pointer, camera, plane) => rayFrom(pointer, camera).ray.intersectPlane(plane, new THREE.Vector3());
