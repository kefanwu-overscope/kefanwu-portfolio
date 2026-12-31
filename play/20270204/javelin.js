// STRAIGHT UP: four of the owner's Javelins race round and over the building of the arcade. This file joins the parts: the rules (jet-core.js), the camera's numbers (jet-camera.js), the
// aircraft (jet-plane.js), sky and water (jet-air.js), the place (jet-place.js), the gates (jet-gates.js), the picture's corners (jet-hud.js) and the sound (jet-voice.js).
// How it was made and what is invented: tools/studio-play-20270119/jet.md. The real aircraft is in progress; nothing here may say that it has flown.
import * as core from './jet-core.js';
import { bendsAt, placeAt, road } from './jet-course.js';
import { createCamera, wholeFov } from './jet-camera.js';
import { WATER, createAir, createWater, picture } from './jet-air.js';
import { seeing, toWorld } from './jet-build.js';
import { createGates } from './jet-gates.js';
import { createPlace, thrown } from './jet-place.js';
import { loadReal } from './jet-real.js';
import { COLOURS, createPlanes, createTrails, loadPlanes } from './jet-plane.js';
import { createHud } from './jet-hud.js';
import { createLightRoom, surface } from './light-room.js';
import { chime, createVoice } from './jet-voice.js';

// What the place's things throw back, by what they are made of (jet-build.js, KIND): glass is dark, lamps shine.
const TINT = 'if (vKind > 0.5 && vKind < 1.5) c = vec3(0.17, 0.22, 0.26); else if (vKind > 1.5 && vKind < 2.5) { glow = 1.2; c *= 0.8; } else if (vKind > 3.5) c = vec3(0.09, 0.15, 0.03);';
// black aircraft against a bright sky: their edges throw the horizon back, a little more than the plain sum gives
const rim = (m) => { const was = m.onBeforeCompile, key = m.customProgramCacheKey.call(m); m.onBeforeCompile = function (s, r) { was.call(this, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', '{ float edge = 1.0 - saturate(dot(normal, geometryViewDir)); radiance *= 1.4 + 2.8 * edge * edge * edge; }\n#include <lights_fragment_end>'); }; m.customProgramCacheKey = () => `${key}|rim`; };
const EXPOSURE = { white: 1.50, warm: 0.0, contrast: 0.15, colour: 1.0, noViolet: true };
const NAMES = ['You', 'Red', 'Yellow', 'Green'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, smooth = (v) => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
const CLOSER = 2.6, END = { turn: -2.4, high: 0.12, wide: 4.4, tall: 3.9, small: 3.2 }; // the last picture: s until the camera is there; how far round, and from below (rad); from how far, m

export async function create(ctx) {
  const { THREE, hud, stage, input, audio, own } = ctx, way = road(), { scene, camera } = stage, calm = ctx.reducedMotion, cam = createCamera({ calm }), V = THREE.Vector3;
  const step = 4, face = await createHud({ ctx, names: NAMES, colours: COLOURS, step, gates: way.gates.length, length: way.finish }), far_ = (share) => { ctx.progress(share); face.loading(share); }; own({ dispose: () => face.remove() });
  far_(0.1); let got = 0; const tell = (job) => job.then((x) => { far_(0.1 + 0.18 * ++got); return x; });
  const [packed, sky, trees] = await Promise.all([tell(loadPlanes(ctx)), tell(picture('sky', ctx)), tell(loadReal(ctx))]);
  stage.centered = false; camera.near = 0.25; camera.far = 3000; camera.updateProjectionMatrix();
  const air = createAir({ ctx, scene, renderer: ctx.renderer, sky }), walls = [], lit = { room: null, low: !!ctx.lowTier, shafts: { jetShaft: { value: [] }, jetHollow: { value: [] } }, surface: surface(ctx.renderer, own), real: trees }, gates = createGates({ ctx, scene, way, glassWalls: walls, surface: lit.surface }), place = await createPlace({ ctx, scene, way, trees, glassWalls: walls, lit });
  if (ctx.signal.aborted) throw new DOMException('The play was left.', 'AbortError');
  const xs = [...way.x], ys = [...way.y], middle = { x: (Math.min(...xs) + Math.max(...xs)) / 2, z: -(Math.min(...ys) + Math.max(...ys)) / 2 }, water = createWater({ ctx, scene, air, coast: place.coast, sand: place.sand, middle, mirror: !ctx.lowTier }), planes = createPlanes({ ctx, scene, packed, sun: air.shared.uSun?.value }), trails = createTrails({ ctx, scene, colours: [...COLOURS, '#ffffff', '#ffffff', '#ffffff', '#ffffff'], points: 28 }), motes = createMotes();
  // everything that stands still gets its light now: the sun's shadows in one picture, and what comes from all sides, with the colour of the walls it comes from
  { const c = air.sun.color, i = air.sun.intensity; gates.frames.updateMatrixWorld(); lit.room = createLightRoom({ renderer: ctx.renderer, own, box: place.box, sun: { way: air.sunWay, color: [c.r * i, c.g * i, c.b * i] }, environment: scene.environment, strength: scene.environmentIntensity, things: [...place.still, { mesh: gates.frames, albedo: [0.8, 0.8, 0.8], solid: false }], tint: TINT, calm: 0.95, ...(ctx.lowTier ? { cell: 4, tall: 3, sharp: 2048, rays: 48, layers: 6, wide: 256 } : { cell: 2.5, tall: 2 }) }); thrown(lit.room, lit.shafts);
    for (const m of [place.grove.material, water.mesh.material]) Object.assign(m.uniforms, lit.room.uniforms, lit.surface.uniforms); const worn = new Set(); scene.traverse((o) => { const m = o.material; if (m?.isMeshStandardMaterial && !m.transparent && !worn.has(m) && !place.includes(o) && !m.customProgramCacheKey().startsWith('jet-place') && m.colorWrite) { worn.add(m); lit.room.wear(m); if (!/^jet-(gates|cloth)/.test(m.customProgramCacheKey())) rim(m); } }); }
  const points = []; for (let s = 0; s < way.length; s += step) { const p = placeAt(way, s, 0, 0); points.push([p.x, -p.y]); } // (the course from above, for the map: metres, x and z of the scene)
  face.course({ points, port: planes.portrait(ctx.renderer) }); const voice = createVoice(audio);
  const headingAt = (s) => { const a = Math.min(Math.floor(s / step), points.length - 4), [x0, z0] = points[a], [x1, z1] = points[a + 3]; return Math.atan2(x1 - x0, z1 - z0); }; let turned = null, ahead_ = [];
  far_(1);

  // The part of the window that a picture is composed for: all of it in the race, but on an upright phone what lies above the thumbs; before and after it what the title, the table and the buttons leave free.
  const rect = { x: 0, y: 0, width: 1, height: 1 }, shift = { x: 0, y: 0, fresh: true };
  function frame(standing, dt) {
    const W = ctx.width, H = ctx.height, name = Math.min(98, 0.25 * W, 0.155 * H), wide = face.size === 'wide' ? Math.min(0.15, Math.max(0, 890 * clamp(Math.min(W / 1440, H / 900), 0.78, 1.6) / W - 0.6)) : 0, tall = face.size === 'tall', ended = ctx.phase === 'done', still = standing || ctx.phase === 'attract', top = tall ? (still ? 74 + 1.6 * name : ended ? 176 : 60) : ended ? 0.04 * H : 0, low = tall ? (still ? 196 : ended ? 350 : 200) : ended ? 0.24 * H : still && !standing ? 0.34 * H : 0; Object.assign(rect, { x: 0, y: top, width: W, height: Math.max(160, H - top - low) });
    const y = H / 2 - rect.y - rect.height / 2, k = dt && !shift.fresh ? 1 - Math.exp(-dt / 0.2) : 1; const x = tall ? 0 : ended ? -(W < 1.5 * H ? 0.29 : 0.23) * W : ctx.phase === 'attract' ? -0.17 * W : -wide * W; shift.y += (y - shift.y) * k; shift.x += (x - shift.x) * k; shift.fresh = false; const v = camera.view; if (!v?.enabled || Math.abs(v.offsetY - shift.y) > 0.2 || Math.abs(v.offsetX - shift.x) > 0.2 || v.fullWidth !== W || v.fullHeight !== H) camera.setViewOffset(W, H, shift.x, shift.y, W, H); return rect;
  }

  /* ---------- the hands ---------- */
  // The mouse is a stick, not a place: a ring that begins in the middle wherever the pointer happens to rest (after a click on Start it rests in a corner), follows every move of the hand at once, one to
  // one, and stops at the end of its reach, so that the way back answers at once too. Only where the window ends too soon for the hidden pointer the ring goes faster, so that a full stick is always there.
  let last = 'key', from = null, seat = null; const pointers = input.pointers, stick = { x: 0, y: 0 }, ring = { x: 0, y: 0 }, REACH = 0.3; // of the free height, for a full stick
  const rest = () => { seat = null; ring.x = ring.y = 0; };
  function mouse(p) {
    if (p.type !== 'mouse') { last = 'touch'; return; } if (last !== 'mouse') { last = 'mouse'; rest(); } const most = 1.08 * REACH * rect.height;
    if (seat) for (const [a, end] of [['x', ctx.width], ['y', ctx.height]]) { const d = p[a] - seat[a], room = Math.max(1, (d > 0 ? end - seat[a] : seat[a]) - 6), left = most - Math.sign(d) * ring[a]; ring[a] = clamp(ring[a] + d * Math.max(1, left / room), -most, most); } seat = { x: p.x, y: p.y };
  }
  input.on('key', () => { last = 'key'; face.aim(null); }); for (const what of ['move', 'hover', 'down']) input.on(what, mouse);
  const right = new V();
  function hands() {
    let up = input.axis([], ['Space', 'ShiftLeft', 'ShiftRight']) > 0, thumb = null; for (const p of pointers.values()) { if (p.type === 'mouse') up = up || p.down !== false; else if (p.startX < ctx.width * 0.56) thumb ||= p; else up = true; }
    if (thumb) { const reach = 50; if (from?.id !== thumb.id) from = { id: thumb.id, x: thumb.startX, y: thumb.startY }; const dx = thumb.x - from.x, dy = thumb.y - from.y, far = Math.hypot(dx, dy); if (far > reach * 1.25) { from.x += dx * (1 - reach * 1.25 / far); from.y += dy * (1 - reach * 1.25 / far); } stick.x = clamp((thumb.x - from.x) / reach, -1, 1); stick.y = clamp((from.y - thumb.y) / reach, -1, 1); face.thumb(stick.x, stick.y); return { ...stick, up }; }
    if (from) { from = null; face.thumb(null); }
    const keyX = input.axis(['ArrowLeft', 'KeyA'], ['ArrowRight', 'KeyD']), keyY = input.axis(['ArrowDown', 'KeyS'], ['ArrowUp', 'KeyW']); if (keyX || keyY) last = 'key';
    if (last !== 'mouse') return { keyX, keyY, up }; if (!input.point.over) seat = null; // (out of the window, and in again somewhere else: no jump)
    const r = REACH * rect.height, soft = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.05) / 0.95, 0, 1); return { x: soft(clamp(ring.x / r, -1, 1)), y: soft(clamp(-ring.y / r, -1, 1)), up };
  }

  /* ---------- a picture ---------- */
  const FACTS = ['s', 'u', 'w', 'v', 'tilt', 'x', 'y'], per = 6 + FACTS.length, now = { time: 0, flyers: Array.from({ length: 4 }, () => ({})) }, look = { shake: 0, fast: 0, up: null, was: [0, 0, 0, 0] }, shade = new V(), eye = new V(), to = new V(), p2 = new V(), UP = new V(0, 1, 0); let ending = 0, clearing = 0, far = 0, was = '', looked = 0, corner = null;
  function draw({ view, state, events, dt, time, phase, real: real_ }) {
    const standing = phase === 'start' || phase === 'loading'; let cut = dt === 0 && standing;
    for (const e of events) {
      if (e.car === 0 && e.type === 'back') { cam.cut(); ctx.runner.cut(); view = ctx.runner.view; trails.cut(); cut = true; }
      if (e.type === 'back' && e.car) trails.cut(e.car);
      if (e.car) continue; if (e.type === 'gate') gates.pass(e.gate); if (e.type === 'crash' || e.type === 'knock') { look.shake = calm ? 0 : e.type === 'crash' ? 1 : 0.35 * e.strength; } if (phase === 'running') face.event(e);
    }
    now.time = view[4 * per]; for (let k = 0; k < 4; k++) FACTS.forEach((name, i) => { now.flyers[k][name] = view[k * per + 6 + i]; }); now.flyers[0].out = state.flyers[0].out;
    const [me] = now.flyers, real = state.flyers[0], { shake } = look; look.shake = Math.max(0, shake - dt * 4);
    // the aircraft
    planes.sort(camera.position);
    for (let k = 0; k < 4; k++) { const at = k * per, one = state.flyers[k], strong = one.out?.why === 'crash' ? 0.2 : core.effort(one), spun = phase === 'countdown' || phase === 'running' || phase === 'attract' || phase === 'done' ? strong : 0.05; look.was[k] += (spun - look.was[k]) * (dt ? 1 - Math.exp(-dt / 0.12) : 1); planes.place(k, view.subarray(at, at + 6), look.was[k], dt); const p = planes.planes[k], fly = clamp((one.v - 8) / 16, 0, 1) * now.flyers[k].tilt; trails.feed(k, p.tail, 0.25 * +(one.off) + 0.75 * fly, dt); }
    planes.done(); { const p = planes.planes[0], hard = clamp((Math.abs(real.bank) - 0.55) / 0.6, 0, 1) * clamp((me.v - 15) / 10, 0, 1) * me.tilt; p.tips.forEach((tip, i) => trails.feed(4 + i, tip, 0.55 * hard, dt)); trails.paint((k) => (k < 4 ? 0.055 : 0.022)); }
    // the camera
    const free = frame(standing, dt), shot = cam.update(now, standing ? 0 : dt, free.width / free.height); eye.set(shot.x, shot.z, -shot.y); to.set(Math.cos(shot.pitch) * Math.cos(shot.yaw), Math.sin(shot.pitch), -Math.cos(shot.pitch) * Math.sin(shot.yaw)); let fov = wholeFov(shot.fov, free.height, window.innerHeight);
    if (standing) pose(eye, to, time); ending = phase === 'done' ? (calm ? 1 : Math.min(1, ending + dt / CLOSER)) : 0; if (ending) fov = mix(fov, close(eye, to, time, smooth(ending), state.ended === 'finished'), smooth(ending)); camera.position.copy(eye); if (shake > 0) camera.position.addScaledVector(p2.set(Math.sin(time * 91), Math.sin(time * 113 + 1), Math.sin(time * 79 + 2)), 0.16 * shake); camera.lookAt(p2.copy(camera.position).add(to)); if (standing) fov = wholeFov(free.width / free.height < 0.9 ? 40 : 42, free.height, window.innerHeight); if (Math.abs(camera.fov - fov) > 1e-3) { camera.fov = fov; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); planes.clear(camera.position, to, !standing, cut ? 0 : dt);
    const spot = planes.planes[0].at; seeing.uMe.value.copy(spot); clearing = standing ? 0 : 1; seeing.uClear.value = clearing;
    // the world
    gates.draw({ state: { ...state, time: now.time }, dt, time, still: calm, lead: !standing && !state.done }); if (gates.sliding) place.slide({ ...gates.sliding, u: gates.sliding.u, gone: clamp((me.s - gates.sliding.g.s + 0.4) / 2.2, 0, 1) }); place.wind.value = calm ? 0 : time; air.look(camera); shade.copy(spot).addScaledVector(planes.planes[0].ahead, 3); air.shade(shade, standing ? 16 : mix(11, 20, clamp(me.v / 30, 0, 1))); water.uniforms.uTime.value = calm ? time * 0.4 : time;
    water.wash.forEach((v, k) => { const p = planes.planes[k], over = p.at.y - WATER, one = state.flyers[k]; v.set(p.at.x, p.at.z, one.off ? clamp(1 - over / 11, 0, 1) * mix(1, 0.32, now.flyers[k].tilt) : 0, 1.4 + 0.35 * over); });
    motes.draw(camera, me.v * me.tilt, planes.planes[0].ahead, dt, !standing && !calm);
    // the corners
    { const h = headingAt(Math.min(real.s, way.finish)); turned = turned === null || cut ? h : turned + Math.atan2(Math.sin(h - turned), Math.cos(h - turned)) * (dt ? 1 - Math.exp(-dt / 0.15) : 0); ahead_.length = 0; if ((looked -= dt) <= 0) { looked = 0.5; corner = face.face.rect('first'); } p2.copy(spot).project(camera); const mine = { x: (p2.x + 1) / 2, y: (1 - p2.y) / 2 }; // (no number over one's own aircraft, none under the place and the clock)
      for (let k = 1; k < 4; k++) { const p = planes.planes[k], d = p.at.distanceTo(camera.position); if (d < 9 || d > 130) continue; p2.copy(p.at); p2.y += 0.9; p2.project(camera); if (p2.z > 1 || Math.abs(p2.x) > 0.96 || Math.abs(p2.y) > 0.86) continue; const x = (p2.x + 1) / 2, y = (1 - p2.y) / 2, off = Math.hypot((x - mine.x) * ctx.width, (y - mine.y) * ctx.height), under = corner && x * ctx.width < corner.right + 16 && y * ctx.height < corner.bottom + 30; if (under) continue; ahead_.push({ k, x, y, size: clamp(1.1 - d / 130, 0.62, 1), show: clamp((off - 0.07 * ctx.height) / (0.05 * ctx.height), 0, 1) * clamp((d - 9) / 4, 0, 1) * clamp((130 - d) / 20, 0, 1) }); }
      if (phase === 'countdown' || (phase === 'running' && state.time < 1.6)) { p2.copy(spot); p2.y += 1.35; p2.project(camera); ahead_.push({ k: 0, x: (p2.x + 1) / 2, y: (1 - p2.y) / 2, size: 1.1, show: clamp((1.6 - state.time) / 0.3, 0, 1) }); } // (which of the four is one's own)
      face.draw(state, { phase, dt, real: real_, heading: turned, tags: ahead_, up: real.up && real.off }); }
    if (phase !== was) { if (phase === 'countdown' || (phase === 'running' && was !== 'countdown')) rest(); was = phase; } const flying = phase === 'running' || phase === 'countdown'; ctx.cursor?.(flying && !(seat && seat.x > ctx.width - 420 && seat.y < 130) ? 'none' : 'default'); if (flying && last === 'mouse' && !from && Math.hypot(ring.x, ring.y) > 0.07 * REACH * rect.height) face.aim({ x: rect.x + rect.width / 2 + ring.x, y: rect.y + rect.height / 2 + ring.y }); else face.aim(null);
    // the sound
    if (phase === 'running' && real.off && look.up !== null && look.up !== real.up && !real.out) audio.cue(real.up ? 'stand' : 'tip'); look.up = real.up; let near = 99, who = 1; for (let k = 1; k < 4; k++) { const d = planes.planes[k].at.distanceTo(spot); if (d < near) { near = d; who = k; } } const side = p2.copy(planes.planes[who].at).sub(camera.position).normalize().dot(right.set(1, 0, 0).applyQuaternion(camera.quaternion)); far = near;
    voice.set({ on: ['running', 'countdown', 'done'].includes(phase) ? 1 : 0, effort: look.was[0], over: me.tilt, speed: me.v, turn: clamp(Math.abs(real.bank) / 1.2, 0, 1), side: clamp(me.x, -1, 1), wobble: real.out ? 1 : 0, near: clamp(1.15 - near / 24, 0, 1) ** 1.6, nearSide: side, nearOver: now.flyers[who].tilt, nearTune: 1 + clamp((state.flyers[who].v - me.v) * (state.flyers[who].s < me.s ? 0.006 : -0.006), -0.09, 0.09), wall: gates.near || 0 });
  }
  // before the race: a slow look at the four on their pads, low, with the course behind them
  // the end: while it comes to rest behind the line the camera goes round it, to the side where the sun is, and comes close, so that the aircraft stands large in the room the words leave
  function close(at, way_, time, e, home) {
    const { at: mine } = planes.planes[0], tall = face.size === 'tall', round = (home ? END.turn : 0) * e + (calm || !home ? 0 : 0.10 * e * Math.sin(time * 0.17)); p2.copy(at).sub(mine).applyAxisAngle(UP, round); way_.applyAxisAngle(UP, round);
    const far = mix(p2.length(), !tall ? END.wide : rect.height < 200 ? END.small : END.tall, e); p2.normalize(); if (home) p2.y = mix(p2.y, -Math.sin(END.high), e); /* (out of time it may hang between walls: only nearer, along the line that is free) */ p2.normalize(); at.copy(mine).addScaledVector(p2, far); way_.lerp(p2.negate(), e).normalize(); return wholeFov(42, rect.height, window.innerHeight);
  }
  function pose(at, way_, time) { const spot = planes.planes, turn = calm ? 0 : Math.sin(time * 0.13), tall = rect.width / rect.height < 0.9; if (tall) { at.set(-5.0 + 0.4 * turn, 1.2, -7.6); way_.set(0.1, 1.3, -1.6).sub(at).normalize(); } else { at.set(-3.05 + 0.3 * turn, 1.05, -4.3 - 0.15 * turn); const a = 0.605 + 0.05 * turn, b = -0.155; way_.set(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)); } }

  function createMotes() { // what rushes by: short bright lines in the air round the camera, longer the faster one flies
    const N = 46, g = own(new THREE.InstancedBufferGeometry()), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes = q.attributes; g.instanceCount = N; const seeds = new Float32Array(3 * N); let s = 5; for (let i = 0; i < seeds.length; i++) { s = (s * 16807) % 2147483647; seeds[i] = s / 2147483647; } g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 3)); const uniforms = { uMid: { value: new V() }, uWay: { value: new V(1, 0, 0) }, uLong: { value: 0 }, uOn: { value: 0 } };
    const mesh = new THREE.Mesh(g, own(new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec3 aSeed; uniform vec3 uMid; uniform vec3 uWay; uniform float uLong; varying vec2 vQ; varying float vA; void main() { vec3 box = vec3(34.0, 20.0, 34.0), p = uMid + (fract(aSeed - uMid / box) - 0.5) * box; vec3 to = cameraPosition - p; float far = length(to); vec3 side = normalize(cross(uWay, to)); vQ = uv; vA = smoothstep(2.0, 6.0, far) * (1.0 - smoothstep(10.0, 17.0, far)); p += uWay * position.x * uLong + side * position.y * (0.012 + 0.0012 * far); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }', fragmentShader: 'uniform float uOn; varying vec2 vQ; varying float vA; void main() { float y = 1.0 - abs(2.0 * vQ.y - 1.0); gl_FragColor = vec4(vec3(0.85, 0.94, 1.0) * uOn * vA * y * vQ.x * (1.0 - vQ.x) * 4.0, 1.0); }' }))); mesh.frustumCulled = false; mesh.renderOrder = 7; scene.add(mesh);
    return { mesh, draw(cam_, v, ahead, dt, on) { const k = on ? clamp((v - 12) / 18, 0, 1) : 0; mesh.visible = k > 0.01; uniforms.uOn.value = 0.42 * k; uniforms.uLong.value = 0.3 + 2.6 * k; uniforms.uWay.value.copy(ahead); uniforms.uMid.value.copy(cam_.position).addScaledVector(ahead, 6); } };
  }

  window.__jet = { lit, get far() { return far; }, planes, water, air, gates, place, trails, cam, camera, face, hands };
  own({ dispose() { delete window.__jet; } });
  return {
    core, runOn: true, input: hands,
    view: (state) => [...state.flyers.flatMap((one, k) => { const p = core.pose(state, k); return [p.x, p.y, p.z, p.heading, p.nose, p.bank, ...FACTS.map((name) => one[name])]; }), state.time], angles: [0, 1, 2, 3].flatMap((k) => [3, 4, 5].map((i) => k * per + i)),
    again() { cam.cut(); trails.cut(); gates.again(); face.fresh(); look.up = null; look.shake = 0; rest(); },
    film: EXPOSURE, draw, compile: () => [[scene, camera], ...(water.mirror ? [[scene, ...water.mirror]] : [])], render({ renderer, scene: s, camera: c }) { place.nearTo(c.position, seeing.uMe.value); const placed = water.reflect(renderer, c, !!air.sun.shadow.map); s.matrixWorldAutoUpdate = !placed; renderer.render(s, c); s.matrixWorldAutoUpdate = true; /* (the mirror has put everything in its place already) */ }, resize(w, h, { cut } = {}) { if (cut) cam.cut(); },
    screen: (name, what) => face.screen(name, what, ctx.runner?.state), press: (phase) => face.press(phase),
    display: () => null, demo: { skill: 0.85, words: 'Autopilot playing' }, linger: 2.6,
    music: { heat: (s) => 0.15 + 0.7 * Math.min(1, Math.max(0, (s.flyers[0].v - 8) / 30)) }, // (opens with the speed)
    react: { lift: (e) => (e.car ? null : { sound: 'rise' }), gate: (e) => (e.car ? null : { sound: 'gate', rate: chime(ctx.runner.state.flyers[0].links), gain: e.tight ? 0.9 : 0.75 }), link: (e) => (e.car ? null : { sound: 'link', rate: chime(e.links) }), knock: (e) => (e.car ? null : { sound: 'knock', gain: 0.5 + 0.5 * e.strength }), touch: { sound: 'knock', gain: 0.5 }, scrape: (e) => (e.car ? null : { sound: 'scrape', flash: 'Too low' }), stall: (e) => (e.car ? null : { flash: 'Too steep. Stand up' }), miss: (e) => (e.car ? null : { sound: 'lost', flash: 'Missed the gate', tone: 'miss' }), crash: (e) => (e.car ? null : { sound: 'crash', flash: 'Crash', tone: 'miss' }), place: (e) => ({ sound: e.up ? 'pass' : 'passed' }), finish: (e) => (e.car ? null : { sound: 'home' }) },
    outcome: (r) => (r.finished ? { head: ['1st', '2nd', '3rd', '4th'][r.place - 1], text: r.won ? 'First over the line.' : r.place === 2 && r.time - Math.min(...ctx.runner.state.flyers.map((one) => one.finish ?? Infinity)) < 1.5 ? 'So close.' : r.place < 4 ? 'Brake later, let go earlier.' : 'Brake when the button glows.' } : 'Out of time. Let go sooner: lying flat is fast.'),
  };
}
