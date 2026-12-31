// HEAVY DUTY, the AURA project's game: the project's robot carries six loads through a workshop, a yard and a store against the clock, each heavier than the last, the race car at the end. This file joins the parts:
// the rules (aura-core.js, aura-course.js, aura-bot.js), the works and their light (aura-scene.js, aura-world.js, aura-shade.js), the robot (aura-robot.js), the loads (aura-loads.js), the way (aura-marks.js), the camera
// (aura-eye.js) and the sound (aura-sound.js). Notes: tools/studio-play-20270119/aura.md. The place, the loads but the car, and every figure of the play are made up for play.
import * as core from './aura-core.js';
import { DOCK, GATES, TRUCKS, roomAt, viewAt, wallAt } from './aura-course.js';
import { createEye } from './aura-eye.js';
import { createLoads, withoutDriver } from './aura-loads.js';
import { createMarks } from './aura-marks.js';
import { createRobot, loadRobot } from './aura-robot.js';
import { createScene } from './aura-scene.js';
import { CUES, driving } from './aura-sound.js';
import { createHands } from './drive-hands.js';
import { seeing } from './jet-build.js';
import { picture } from './jet-air.js';
import { film } from './light-film.js';
import { loadPlants } from './light-plants.js';
import { loadSurfaces } from './light-surface.js';
import { createRaceCar, loadCarShade } from './race-car-real.js';
import { createTextures } from './race-material.js';
import { compileUntil } from './stage.js';

const SHOWN = [3.5, 0, 0.4, -0.60], POSED = { phase: 'haul', leg: 1, carried: core.LOADS[1] }; // where the robot stands before the start, and what it carries there
const FILM = { white: 1.46, warm: 0.03, contrast: 0.12, colour: 1.06, noViolet: true }, INSET = 6; // INSET: the layer of what is seen in the round window of the dial
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => u * u * (3 - 2 * u), NOTES = [1, 1.125, 1.25, 1.5, 1.6875, 2, 2.25, 2.5];
const LANES = TRUCKS.map(({ way }) => [Math.min(...way.map((p) => p[0])), Math.max(...way.map((p) => p[0])), Math.min(...way.map((p) => p[1])), Math.max(...way.map((p) => p[1]))]);
const TRICKS = { near: 'Near miss', slide: 'Slide', caught: 'Caught it', air: 'Air', door: 'Under the door', spot: 'On the spot', clean: 'Clean load', second: 'Time left' };

export async function create(ctx) {
  const { THREE, hud, stage, audio, own, renderer } = ctx, { parts } = hud, { scene, camera } = stage, calm = ctx.reducedMotion, touch = matchMedia('(pointer: coarse)').matches, low = !!ctx.lowTier; let got = 0;
  const tell = (job) => job.then((x) => { ctx.progress(0.05 + 0.14 * ++got); return x; }), breathe = async (share) => { ctx.progress(share); await new Promise((yes) => setTimeout(yes)); if (ctx.signal.aborted) throw new DOMException('left', 'AbortError'); };
  const [packed, sky, plants, surfaces] = await Promise.all([tell(loadRobot(ctx)), tell(picture('sky', ctx)), tell(loadPlants(ctx)), tell(loadSurfaces(ctx, ['concrete-painted', 'asphalt-fresh']))]); await breathe(0.65);
  stage.centered = true; camera.near = 0.1; camera.far = 1500; camera.updateProjectionMatrix();
  const world = createScene({ ctx, scene, sky, plants, surfaces }); await breathe(0.8);
  const robot = createRobot({ own, packed }), marks = createMarks({ own, scene }), loads = createLoads({ own, scene, material: world.moving, legs: core.LOADS }), eye = createEye(camera, { calm }); world.wear(robot.material); scene.add(robot.root); robot.root.rotation.order = 'YXZ';
  ctx.parts = { world, robot, marks, loads, eye }; // (for the tools)
  audio.cues(CUES); const drive = audio.voice(driving);

  // ---- the race car comes last, so it is fetched when the run has begun, and without who sits in it ----
  let asked = null; const fetchCar = () => { asked ??= (async () => { const textures = own(createTextures()), shade = withoutDriver(await loadCarShade({ signal: ctx.signal })), car = own(createRaceCar({ textures, shade, simple: low, fine: false, sky: { texture: scene.environment, strength: 0.9 } })); car.update({ x: 0, z: 0, heading: 0 }, 0); inset(car.root); const alone = new THREE.Group(); alone.add(car.root); alone.visible = false; scene.add(alone); await compileUntil(renderer, ctx.signal, alone, camera, null, scene).catch(() => {}); if (ctx.signal.aborted) return; alone.removeFromParent(); loads.take(car); })().catch((error) => { if (error?.name !== 'AbortError') { console.warn('The race car did not come:', error); asked = null; } }); };

  // ---- the hands ----
  let pads = { steer: 0, throttle: 0, brake: 0 }; hud.keys([[['↑'], 'Go'], [['←', '→'], 'Steer'], [['↓'], 'Brake, back'], [['Mouse'], 'Hold and drag']]); hud.style('.rh .dial .foot { display: none !important } .rh .call { top: 31% } .rh.tall .call:not(:has(.big)):not(.none) { top: calc(300px + var(--drop)) } .rh.tall .chain { top: calc(178px + var(--drop)); right: 92px } .rh.tall[data-chain] .map { opacity: 1 } @media (max-aspect-ratio: 17/20) { .rh .call .slab { flex-direction: column; gap: 0; justify-content: center; } .rh .call .slab small { margin-top: calc(-14 * var(--u)); } .rh.tall .call .slab:has(small) { height: 88px; padding-bottom: 9px; } }'); hud.onThumbs = (now) => { pads = now; };
  const hands = createHands({ input: ctx.input, thumbs: () => pads, act: (name) => ctx.act?.[name]?.(), shown: (x) => parts.steer(x), feel: () => parts.look?.feel ?? 'normal' }); own(hands);
  const input = () => { const h = hands.read(), space = ctx.input.axis([], ['Space']) > 0; return { ...(h.steer === undefined ? { steer: h.key || 0, keys: true } : { steer: h.steer, keys: false }), go: h.throttle, stop: Math.max(h.brake, space ? 1 : 0) }; };

  // ---- the round window of the dial: the robot from behind, and how the load stands ----
  const port = parts.port(), round = document.createElement('canvas'), pen = round.getContext('2d'); round.style.cssText = 'width:100%;height:100%;border-radius:50%;display:block'; port.append(round); const back = new THREE.PerspectiveCamera(30, 1, 0.2, 40), glass = new THREE.Color('#1d2833'), clear = new THREE.Color(); back.layers.set(INSET); world.air.sun.layers.enable(INSET);
  const inset = (root) => root.traverse((o) => o.layers.enable(INSET)); inset(robot.root); inset(loads.root); let turnOf = 0;
  function dial() {
    const upright = ctx.width < ctx.height * 0.85; round.style.visibility = upright ? 'hidden' : ''; if (upright) return; const side = Math.round(port.clientWidth), ratio = renderer.getPixelRatio(), n = Math.floor(side * ratio); if (n < 8 || (low && turnOf++ % 3)) return; if (round.width !== n) round.width = round.height = n; const { shadowMap, domElement } = renderer, shadows = shadowMap.autoUpdate, a = renderer.getClearAlpha(), tall = now.tall, o = 3.4 + 1.2 * Math.max(0, tall - 0.8) + 0.5 * now.long; renderer.getClearColor(clear);
    back.position.set(now.x - Math.sin(now.h) * o, now.y + 0.62 + 0.42 * tall + 0.25, now.z - Math.cos(now.h) * o); back.lookAt(now.x, now.y + 0.24 + 0.36 * tall, now.z); back.updateMatrixWorld(); shadowMap.autoUpdate = false; renderer.setClearColor(glass, 1); renderer.setScissorTest(true); renderer.setScissor(0, 0, side, side); renderer.setViewport(0, 0, side, side); renderer.render(scene, back); pen.drawImage(domElement, 0, domElement.height - n, n, n, 0, 0, n, n); renderer.setScissorTest(false); renderer.setViewport(0, 0, ctx.width, ctx.height); renderer.setClearColor(clear, a); shadowMap.autoUpdate = shadows;
  }

  // ---- a picture ----
  const now = { x: 0, y: 0, z: 0, h: 0, vx: 0, vz: 0, tall: 0, long: 0, rotation: robot.root.rotation }, sway = { x: 0, z: 0 }, last = { phase: '', leg: -1, tick: 0, creak: 0, hint: 0, spill: 0, chip: '' }, at = new THREE.Vector3(), p = new THREE.Vector3(); let seen = null, loud = false, mapped = false, slid = 0, rested = 0, pitch = 0, drop = 0, trucksNow = [], end = null, lies = null, settled = 0, apart = 0; const farOf = (upright, long, tall) => (upright ? 5.4 : 4.6) + (upright ? 3.4 : 2.6) * long + 2.2 * Math.max(0, tall - 0.9); // (m: from where the whole of it is in the picture)
  const view = (s) => [s.x, s.y, s.z, s.h, s.turn, s.roll[0], s.roll[1], s.roll[2], s.roll[3], s.sway.x, s.sway.z, s.vx, s.vz, s.time, ...s.trucks.flatMap((t) => [t.x, t.z, t.h])];
  function draw({ view: v, state, events, dt, phase, time }) {
    if (!v) return; const standing = phase === 'start' || phase === 'loading', ended = phase === 'done', upright = ctx.width < ctx.height * 0.85, flat = ctx.height < 480; if (seen !== phase) { if (phase === 'start' || seen === 'start' || seen === null) eye.cut(); if (phase === 'countdown') { audio.cue('contactor', { gain: 0.6, delay: 0.15 }); fetchCar(); } if (phase === 'attract' || phase === 'running') fetchCar(); if (phase === 'paused' && marks.path.length) parts.plan?.(marks.path.map(([x, z]) => [4 * x, 4 * z]), 0, [], { step: 2, closed: false }); if (ended) { rested = time; trucksNow = state.trucks; const f = state.spilt; lies = f ? [f.x + 0.7 * (f.side * Math.cos(f.h) + f.along * Math.sin(f.h)) + 0.31 * f.vx, f.z + 0.7 * (f.along * Math.cos(f.h) - f.side * Math.sin(f.h)) + 0.31 * f.vz] : [v[0], v[2]]; const one = f || state.phase === 'haul' || state.phase === 'give' ? core.legOf(state) : state.phase === 'home' ? core.LOADS[core.LOADS.length - 1] : null, big = ['tubes', 'chassis', 'car'].includes(one?.key) ? 1 : 0; end = free((v[0] + lies[0]) / 2, (v[2] + lies[1]) / 2, v[3], upright, farOf(upright, big, one?.tall || 0) + (apart = f ? 0.6 + 1.1 * big : 0), 0.8 + 0.9 * big); /* (robot and load side by side need more room) */ } seen = phase; }
    [now.x, now.y, now.z, now.h] = standing ? SHOWN : v; now.vx = v[11]; now.vz = v[12]; sway.x = standing ? 0 : v[9]; sway.z = standing ? 0 : v[10]; const load = standing ? core.LOADS[1] : state.phase === 'home' ? core.LOADS[core.LOADS.length - 1] : state.phase === 'haul' || state.phase === 'give' || (ended && state.phase === 'spill') || (state.phase === 'take' && state.wait < 0.3) ? core.legOf(state) : null, tall = load ? load.tall : 0; now.tall += (tall - now.tall) * (dt ? 1 - Math.exp(-dt / 0.35) : 1); now.long += ((load?.key === 'tubes' || load?.key === 'chassis' || load?.key === 'car' ? 1 : 0) - now.long) * (dt ? 1 - Math.exp(-dt / 0.4) : 1);
    for (const e of events) { if (e.type === 'cone') world.knockCone(e.k, e.vx, e.vz); else if (e.type === 'bump') eye.kick(clamp(e.speed / 3.2, 0.2, 1)); else if (e.type === 'spill') eye.kick(0.8); else if (e.type === 'land') { eye.kick(0.5); drop = Math.min(0.05, 0.014 * e.speed); } else if (e.type === 'loaded') { eye.kick(0.25); drop = 0.022; } }
    // the ramp, and off the edge of the store: its nose follows the floor
    const nose = { x: now.x + 0.24 * Math.sin(now.h), z: now.z + 0.24 * Math.cos(now.h) }, tail = { x: now.x - 0.24 * Math.sin(now.h), z: now.z - 0.24 * Math.cos(now.h) }, under = floorAt(nose.x, nose.z) - floorAt(tail.x, tail.z), want = state.air > 0.03 ? 0.10 : Math.abs(under) < 0.2 ? -Math.atan2(under, 0.48) : 0; pitch += (want - pitch) * (dt ? 1 - Math.exp(-dt / 0.06) : 1); drop *= Math.exp(-dt * 11);
    robot.root.position.set(now.x, now.y - drop, now.z); robot.root.rotation.set(pitch, now.h, 0); robot.pose(v[4], [v[5], v[6], v[7], v[8]]); const poses = trucksNow = state.trucks.map((_, k) => ({ x: v[14 + 3 * k], z: v[15 + 3 * k], h: v[16 + 3 * k] }));
    world.draw({ time: v[13], doors: state.doors, truckPoses: poses, robot: now, dt }); loads.draw({ state: standing ? POSED : ended && state.spilt ? { ...state, wait: 1, spilt: { ...state.spilt, time: state.spilt.time + time - rested } } : state, /* (dropped as the clock ran out: it falls to its end and stays there) */ robot: { x: now.x, y: now.y - drop, z: now.z, h: now.h, rotation: robot.root.rotation }, sway, dt, time, legOf: core.legOf, TAKE: core.TAKE, GIVE: core.GIVE, DOWN: core.DOWN });
    world.shades.set(0, { x: now.x, y: floorAt(now.x, now.z) + 0.012, z: now.z, heading: now.h, wide: 0.72, deep: 0.9, soft: 0.14, dark: 0.66, lift: Math.max(0, now.y - floorAt(now.x, now.z)) }); const goal = core.goalOf(state), carries = state.phase === 'haul' || state.phase === 'spill'; const fresh = marks.update({ goal, x: now.x, z: now.z, y: now.y, loaded: carries, time, dt, calm, seen: !ended && !standing });
    // ---- the camera
    if (standing) { const wide = upright ? 0 : 0.62; eye.near({ ...now, x: now.x, z: now.z }, { round: 0.62 + (calm ? 0 : 0.10 * Math.sin(time * 0.2)), out: 6.0, up: 1.15, on: upright ? 0.80 : 0.42, fov: upright ? 46 : 34 }); shift(upright ? 0 : 1.75 * wide); }
    else if (ended) { const u = calm ? 1 : ease(clamp((time - rested) / 1.6)), far = farOf(upright, now.long, now.tall) + apart, round = (end.side < 0 ? -1 : 1) * Math.PI * (1 - u) + (end.side + (calm ? 0 : 0.03 * Math.sin(time * 0.2))) * u, x = now.x + (lies[0] - now.x) * 0.5 * u, z = now.z + (lies[1] - now.z) * 0.5 * u, here = { x, y: now.y, z, h: now.h }, way = eye.room(here, round, end.out), out = end.out * u ** 4 + way * (1 - u ** 4), fov = 2 * Math.atan(Math.tan((upright ? 23 : 18) * Math.PI / 180) * Math.min(1.7, far / out)) * 180 / Math.PI; settled = end.clear ? u ** 4 : 0; eye.near(here, { round, out, up: 2.3 + (end.high ? 0 : -1 - 0.45 * now.long) * u ** 8 + 2 * (1 - u) * (1 - out / end.out), /* (over the low things on the way round, down at the end) */ on: upright ? 0.45 : 0.1 + 0.4 * Math.max(0, now.tall - 0.9), fov }); shift(upright ? 0 : 0.2 - 0.1 * now.long); } // (the frame itself moves the middle to the right, beside the words)
    else eye.chase({ ...now }, dt, { long: now.long, tall: now.tall, upright, low: flat });
    marks.save(phase === 'running' || phase === 'attract' ? core.rescue(state) : null, { x: now.x, y: now.y, z: now.z, tall: now.tall, wide: load?.key === 'car' ? 0.95 : 0.62 }, camera, time, dt, calm); seeing.uMe.value.set(now.x, now.y + 0.35 + 0.3 * now.tall, now.z); seeing.uClear.value = standing ? 0 : ended ? 1 - settled : 1; /* (at the end one stands where nothing is in the way, and there things are solid again) */ seeing.uNear.value = 0.4; camera.updateMatrixWorld(); world.air.look(camera); world.air.shade(at.set(now.x, now.y, now.z), low ? 6 : 9);
    // ---- what one hears
    const pace = Math.hypot(now.vx, now.vz), run = phase === 'running' || phase === 'countdown'; slid = state.slide || 0; if (run) { loud = true; drive.set({ speed: pace, push: state.foot || 0, brake: state.stop || 0, slip: { front: clamp(slid / 2.4), rear: clamp(slid / 2.4) }, turn: 0, surface: { grass: 0, gravel: 0 }, kerb: 0, ready: 1, level: 0.62 }); } else { if (loud) drive.set({ rest: true }); loud = false; }
    if (!run) { hands.poll(phase); return; } hands.poll(phase); board(state, dt, phase, fresh);
  }
  const floorAt = (x, z) => core.floorAt(x, z);
  // from which side the robot is seen best at the end, and how far back the camera may go there: no wall, post or truck in the line of sight, and little of it in what the picture shows beside the robot
  // Where one stands at the end: round it, near or farther, low or over the things that stand about, there where least of the picture is taken by what stands before it. Seventeen looks across the picture say how much that is.
  // The trucks drive on after the end: their ways are kept out of the picture's front too, where there is a choice; where not, what comes before the robot is seen through, as in the run.
  function free(x, z, h, upright, far, half) {
    const wide = Math.tan((upright ? 23 : 18) * Math.PI / 180) * ctx.width / ctx.height, mid = upright ? 0.5 : 0.72, trucks = (X, Z) => Math.min(...trucksNow.map((t) => Math.hypot(t.x - X, t.z - Z) - 1.1)); let best = null;
    const lane = (X, Z) => Math.min(...LANES.map(([x0, x1, z0, z1]) => { const u = Math.max(x0 - X, X - x1), v = Math.max(z0 - Z, Z - z1); return u < 0 && v < 0 ? Math.min(-u, -v) : Math.hypot(Math.max(0, u), Math.max(0, v)); }));
    for (const high of [false, true]) for (const share of [1, 0.85, 0.7]) for (let k = 0; k < 28; k++) {
      const side = (k & 1 ? -1 : 1) * (0.5 + 0.16 * (k >> 1)), a = h + side, out = far * share, sin = Math.sin(a), cos = Math.cos(a), X = x + out * sin, Z = z + out * cos, near = Math.min(trucks(X, Z), high ? viewAt(X, Z) : roomAt(X, Z)); if (near < 0.45 || wallAt(X, Z) < 0.6) continue;
      let cost = 0.6 * Math.max(0, 1.15 - near) + 0.05 * Math.abs(side) + 0.35 * (1 - share) + (high ? 0.12 : 0) + (lane(X, Z) < 1.5 ? 0.6 : 0), hidden = 0;
      for (let ray = -8; ray <= 8 && !(best && cost >= best.cost); ray++) { const over = 2 * wide * ((ray + 8) / 16 - mid), at = Math.abs(over) * out < half; let crossed = false; for (let t = 0.4; t < out - 0.9; t += 0.3) { const px = X - t * (sin - over * cos), pz = Z - t * (cos + over * sin); if ((high ? viewAt(px, pz) : roomAt(px, pz)) < 0.2 || trucks(px, pz) < 0 || GATES.some((g) => (X - g.x) * (px - g.x) < 0 && Math.abs(pz - g.z) < 2.2)) { cost += at ? 0.3 : 0.07 * (1.6 - t / out); if (at) hidden++; break; } if (!crossed && lane(px, pz) < 0.7) { crossed = true; if (at) hidden++; cost += at ? 0.12 : 0.02; } } }
      if (!best || cost < best.cost) best = { cost, side, out, high, clear: !hidden };
    }
    return best || { side: 0.7, out: Math.min(3, far), high: true, clear: false };
  }
  // the thing stands beside the words: camera and what it looks at go to the side together (m)
  function shift(by) { if (!by) return; p.setFromMatrixColumn(camera.matrixWorld, 0); camera.updateMatrixWorld(); p.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(-by); camera.position.add(p); }
  function board(state, dt, phase, fresh) {
    parts.clock(Math.max(0, state.clock)); const total = core.LOADS.length; parts.plates('Load', `${Math.min(total, state.made + 1)}/${total}`, `${Math.round(state.score)}`.replace(/\B(?=(\d{3})+$)/g, ',')); const out = state.carried ? state.sway.out : 0;
    parts.gauge({ value: clamp(-sway.x / 1.3, -1, 1), play: 0.12, word: state.phase === 'spill' ? 'Dropped' : !state.carried ? (state.phase === 'take' ? 'Loading' : 'Empty') : out > 0.98 ? 'Going!' : out > 0.6 ? 'Leaning' : core.legOf(state).name, tone: out > 0.6 || state.phase === 'spill' ? 'warn' : '' }); parts.steer(clamp(state.ask, -1, 1)); parts.pedals(state.foot, state.stop);
    if (fresh || !mapped) { mapped = true; if (marks.path.length > 1) { parts.map.el.hidden = false; parts.map.set(marks.path.map(([x, z]) => [4 * x, 4 * z]), { step: 2, closed: false, scale: 1.25 }); } } if (marks.path.length > 1) parts.map.at(0, now.h);
    const help = guide(state, dt, phase); if (phase !== 'running') { parts.tell(help); return; } const warn = core.rescue(state); parts.tell(!warn ? help : warn.side ? (warn.side < 0 ? '← Steer under it' : 'Steer under it →') : warn.way > 0 ? 'Off the brake, go' : 'Ease off', warn && out > 0.95 ? 'bad' : ''); if (warn && (last.creak -= dt) <= 0) { last.creak = 0.42; audio.cue('creak', { gain: 0.5 + 0.5 * out, rate: 0.9 + 0.3 * out }); }
    const whole = Math.ceil(state.clock); if (state.clock < 10 && whole !== last.tick && state.clock > 0) { last.tick = whole; audio.cue('tick', { gain: state.clock < 5 ? 1 : 0.6, rate: state.clock < 5 ? 1.2 : 1 }); }
  }

  // ---- what somebody who plays for the first time is told, in one line: how to go; to follow the arrows; that he has them behind him; how to get away from a wall. The words are FULL THROTTLE's.
  const HOW = { keys: ['Hold ↑ to go', '↓ backs out'], mouse: ['Hold the mouse or ↑ to go', 'Pull the mouse back to back out'], touch: ['Hold GO', 'BRAKE backs out'] }; let away = 0, moved = false;
  function guide(state, dt, phase) {
    const pace = Math.hypot(state.vx, state.vz), how = HOW[touch ? 'touch' : ctx.input.by === 'mouse' ? 'mouse' : 'keys']; if (phase === 'running' && pace > 1.5) moved = true; if (phase === 'countdown' || !moved) return how[0]; if (state.pressed > 0.45) return how[1];
    const path = marks.path, busy = state.phase !== 'fetch' && state.phase !== 'haul', next = path[Math.min(path.length - 1, 5)]; let off = 0; if (!busy && next) { const x = next[0] - state.x, z = next[1] - state.z; off = Math.hypot(x, z) > 1.2 ? Math.atan2(x * Math.cos(state.h) - z * Math.sin(state.h), x * Math.sin(state.h) + z * Math.cos(state.h)) : 0; } // (plus: to the left)
    away = Math.abs(off) > 1.75 ? away + dt : Math.abs(off) < 1.0 || busy ? 0 : away; if (away > 0.5) return off > 0 ? '← Turn round' : 'Turn round →'; return state.leg === 0 && state.phase === 'haul' && state.legTime < 3 ? 'Follow the arrows' : '';
  }
  await breathe(0.92);
  return { core, view, angles: [3, ...core.create().trucks.map((_, k) => 16 + 3 * k)], runOn: true, input, film: FILM, draw, linger: (state) => (state?.won ? 2.4 : 1.8),
    update: (dt) => hands.frame(performance.now(), dt), demo: { skill: 0.9, words: 'Autopilot driving' },
    compile: () => (world.mirror ? [[scene, camera], [scene, camera, world.mirror.target]] : [[scene, camera]]),
    render({ renderer: r }) { if ((seen === 'running' || seen === 'countdown') && world.air.sun.shadow.map) { film(r, 0.95); dial(); film(r, FILM); } if (world.mirror && world.air.sun.shadow.map) { world.mirror.draw(scene, camera, now.y > DOCK - 0.2 ? DOCK : 0, (hidden) => { world.shades.mesh.visible = !hidden; }); film(r, FILM); } r.render(scene, camera); },
    again() { away = 0; mapped = false; pads = { steer: 0, throttle: 0, brake: 0 }; hands.forget(); world.reset(); marks.cut(); eye.cut(); parts.tell(''); Object.assign(last, { tick: 0, creak: 0 }); drop = 0; },
    enter() { eye.cut(); }, resize() { eye.cut(); },
    facts: (state) => [[`${state.made}/${core.LOADS.length}`, 'Loads'], [Math.round(state.score), 'Points'], [Math.max(0, state.clock).toFixed(1), 'Seconds']],
    music: { heat: (s) => clamp(0.18 + 0.09 * s.made + 0.07 * s.chain.n + (s.clock < 12 ? 0.35 : 0)) },
    react: {
      take: (e) => { parts.call(e.name, { small: e.hint, seconds: 1.5 }); return { sound: 'hoist' }; }, loaded: () => ({ sound: 'down' }), give: () => ({ sound: 'hoist', rate: 1.15 }),
      delivered: (e) => { parts.call(e.last ? 'All six' : 'Delivered', { small: e.last ? 'home' : `+${e.gift} s`, seconds: 1.2 }); return { sound: 'brought', rate: e.last ? 1.26 : 1 }; },
      link: (e) => { parts.skill(TRICKS[e.how] ?? e.how, e.points, { hold: core.FUSE }); return { sound: e.how === 'caught' ? 'caught' : 'trick', rate: NOTES[Math.min(NOTES.length - 1, e.n - 1)] }; }, bank: () => { parts.bank(); return null; }, broken: () => { parts.drop(); return null; },
      spill: () => { parts.call('Dropped', { small: `−${core.LOST} s`, seconds: 1.3 }); return { sound: 'spill' }; }, again: () => ({ sound: 'down', gain: 0.7 }),
      bump: (e) => ({ sound: 'knock', gain: clamp(0.35 + e.speed / 5), rate: e.what === 'truck' ? 0.85 : e.what === 'door' ? 1.3 : 1 }), brush: () => ({ sound: 'knock', gain: 0.22, rate: 1.4 }), cone: () => ({ sound: 'cone', gain: 0.7 }), land: (e) => ({ sound: 'land', gain: clamp(0.3 + 0.2 * e.speed) }), horn: () => ({ sound: 'horn', gain: 0.8 }), out: () => { parts.call('Time', { seconds: 1.4 }); return { sound: 'late' }; }, won: () => null,
    },
    outcome: (r) => ({ text: r.ok ? 'All six loads home.' : r.lost >= 3 ? `${r.lost} loads dropped. Slower round the corners.` : r.bumps > 6 ? 'Too many knocks. Tap the brake to swing round.' : r.made ? 'Out of time. Tricks give seconds.' : 'Out of time. Follow the arrows.', facts: [[`${r.made}/${r.of}`, 'Loads'], [r.lost, 'Dropped'], [Math.max(0, r.left).toFixed(1), 'Seconds left']] }),
    dispose() { seeing.uNear.value = 1; drive.made?.stop?.(); } };
}
