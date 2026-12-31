// The steering project's game, CONE RUSH. Race: three laps through cones, seen from low behind the car; the visitor only steers, with the project's own steering system in the dial, and the free
// play of its wheel changes on the way, between the three angles the site publishes. By hand: the same steering system large, to feel each of the three at every reversal.
// Rules: steering-core.js, steering-course.js. Pictures: steering-look.js, -side.js, -gates.js, -rig.js, -eye.js and the races' shared modules. Sounds: steering-sound.js. Words: steering-words.js.
// Notes: tools/studio-play-20270119/steering.md.
import * as THREE from 'three';
import * as core from './steering-core.js';
import { CAR, STEP as STEP_OF_RULES, lash } from './race-core.js';
import { REACH, createKeys, landed } from './race-hand.js';
import { createTextures } from './race-material.js';
import { createRaceWorld } from './race-world.js';
import { createRaceCar, loadCarShade } from './race-car-real.js';
import { loadBrakeParts } from './race-insets.js';
import { BLUE, MIRROR, createCarLight } from './race-car-light.js';
import { LOOKS, borrow, loadScenery } from './race-scenery.js';
import { film, withFilm } from './light-film.js';
import { beginWorld, buildWorld } from './race-scenery-steps.js';
import { createSweep, paintRoad } from './race-rush.js';
import { compileUntil } from './drive-warm.js';
import { LENS, createEye } from './steering-eye.js';
import { createGateMarks } from './steering-gates.js';
import { ANGLES, carOf, ground, groundCourse, raceCourse, viewOf } from './steering-look.js';
import { RIG, createSteeringRig } from './steering-rig.js';
import { createSide } from './steering-side.js';
import { CUES, driving } from './steering-sound.js';
import { GAMES, PLAYS, anglesRow, createWords, playOf } from './steering-words.js';

const FILM = { ...LOOKS.golden.film, white: 1.14 }; // (one drives away from the sun more often than in HOT LAP: a little more light on the film)
const { WHEEL_MOST, course, shown, LAPS } = core, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (u) => u * u * (3 - 2 * u), DEG = Math.PI / 180;
const NOTES = [1, 1.125, 1.25, 1.5, 1.6875, 2, 2.25, 2.5]; // a row of clean gates climbs
const SIZE = Object.freeze({ nose: CAR.nose, tail: CAR.long - CAR.nose, half: CAR.wide / 2 });
// the start screen's pictures: the hand wheel, and on it the free play at its true angle (tools/studio-play-20270119/steering-tiles.cjs)
const PICTURES = { run: 'race.8f9036bcf90e12e1', hand: 'by-hand.11c0bfccf4abfdd3' }, picture = (name) => new URL(`../../assets/play/20270119/steering/${PICTURES[name]}.webp`, import.meta.url).href;
const HAND_MOST = 90; // deg the wheel turns by hand to each side
const seconds = (score, _, share = 1) => (core.secondsOf(score) * share).toFixed(2); // (share: on its way up to it)
const signed = (v, digits = 2) => `${v < 0 ? '\u2212' : '+'}${Math.abs(v).toFixed(digits)}`;
// The dial's ring shows the free play twenty times as wide as it is beside the wheel's whole way, so that it can be seen at a glance; the pointer leaves the gap exactly when the wheel does.
// The true angle is the coloured window in the round dial below it.
const GAP = (wide) => wide / 20, onRing = (wheel, wide) => { const half = wide / 2, a = Math.abs(wheel), g = GAP(wide); return Math.sign(wheel) * (a < half ? a / half * g : g + (a - half) / (WHEEL_MOST - half) * (1 - g)); };

// the glass behind the wheel in the dial: light in the middle, dark at its rim
function glass() { const c = document.createElement('canvas'); c.width = c.height = 128; const pen = c.getContext('2d'), g = pen.createRadialGradient(58, 46, 4, 64, 64, 66); g.addColorStop(0, '#a9bccb'); g.addColorStop(0.5, '#62798b'); g.addColorStop(1, '#1b2733'); pen.fillStyle = g; pen.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, depthWrite: false })); } // (a pane of its own: as the scene's background it would leave a shader behind in the renderer)

// the land needs no picture: it is made while they come, or before, when somebody stands at the machine (frame.js)
const plain = ({ lowTier, width, height }) => lowTier || Math.min(width, height) < 500;
export const early = (given) => beginWorld({ renderer: given.renderer, course: groundCourse, simple: plain(given), signal: given.signal, hurry: given.hurry });

export async function create(ctx) {
  const { hud, input, stage, renderer, models, audio, play: { games } } = ctx, touch = matchMedia('(pointer: coarse)').matches, simple = plain(ctx), { camera } = stage, { parts } = hud, calm = () => ctx.reducedMotion;
  // ---- the picture ----
  const breathe = async (share) => { ctx.progress(share); await new Promise((yes) => { let done = false; const go = () => { if (!done) { done = true; yes(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 60); }); if (ctx.signal.aborted) throw new DOMException('left', 'AbortError'); }; // (the page goes on moving while the ground is laid out)
  const textures = ctx.own(createTextures()); ctx.progress(0.05);
  const begun = ctx.early?.simple === simple ? ctx.early : ctx.own(early(ctx));
  const [pictures, shade, brake, model] = await Promise.all([loadScenery({ signal: ctx.signal, simple }), loadCarShade({ signal: ctx.signal }).catch((error) => { if (ctx.signal.aborted) throw error; return null; }), loadBrakeParts({ signal: ctx.signal }), models.detail('steering', { from: RIG })]); ctx.own(pictures); ctx.own(brake); await breathe(0.3);
  // the races' own landscape round this course, and from their first world what moves in it: the cones, the smoke, the marks of the tyres; beside the road what this course has of its own
  const scene = new THREE.Scene(), marks = ctx.own(createGateMarks()), world = ctx.own(await buildWorld({ begun, renderer, textures, pictures, course: groundCourse, extra: marks.paint, simple, scene, plan: { boards: false }, breathe: (u) => breathe(0.3 + 0.55 * u) })), loose = ctx.own(createRaceWorld({ renderer, textures, course: { ...raceCourse(), rubber: false }, simple, scene: new THREE.Scene() })); world.group.add(borrow(loose), marks.root); marks.dress(world.props.parts[0].material);
  const side = ctx.own(createSide(world)); world.group.add(side.root); await breathe(0.88);
  const car = ctx.own(createRaceCar({ textures, shade, simple, fine: false, sky: { texture: world.environment.texture, strength: MIRROR } })), light = ctx.own(createCarLight(car, { flap: BLUE })), eye = createEye(camera, { calm }), rig = ctx.own(createSteeringRig({ model })), sweep = ctx.own(createSweep(renderer, LENS, { calm, simple, low: ctx.lowTier, wall: 10.4 }));
  // (the car's close-up is never asked for: 0.9 MB more on the wire, and no camera here comes near enough to need it)
  car.fitBrakes(brake); scene.add(car.root, light.root); await breathe(0.92);
  ctx.parts = { world, car, light, marks, side, eye, sweep }; // (for the tools)
  // the steering system in the dial: its own small scene, copied into the round window of the interface (hud.parts.port)
  const over = new THREE.Scene(), overEye = new THREE.PerspectiveCamera(20, 2, 1, 40); over.environment = world.environment.texture; over.environmentIntensity = 1.5; over.background = new THREE.Color(0x1b2733); const pane = glass(); ctx.own(pane.geometry); ctx.own(pane.material); ctx.own(pane.material.map); over.add(pane);
  { const key = new THREE.DirectionalLight(0xfff4e6, 3.4), rim = new THREE.DirectionalLight(0xe4efff, 5.0), low = new THREE.DirectionalLight(0xdce6f4, 0.5); key.position.set(2.5, 5, -5); rim.position.set(-3, 4, 4); low.position.set(0, -2, -5); over.add(key, rim, low); }
  // by hand: the same steering system, large, on the same tarmac in the same daylight, where the car stands before the start
  const HAND = { x: 0, z: 1.5, scale: 0.5 }, still = { x: HAND.x, z: HAND.z, heading: 0, height: 0, hidden: true, contacts: [0, 1, 2, 3].map(() => ({ x: 1e6, z: 1e6 })) };

  // ---- the controls ----
  let play = core.BY_HAND.first, grab = null, thumb = 0, landing = null, hand = core.newHand(); const words = createWords(hud, { calm }); ctx.own(words); // play: the free play one feels by hand
  hud.keys([[['←', '→'], 'Steer'], [['Mouse'], 'Drag']]); hud.onThumbs = ({ steer }) => { if (!steer) landing = null; thumb = steer ? landed(steer, landing ??= steer) : 0; };
  const steered = createKeys(input, { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }), feel = () => parts.look?.feel, wide = () => core.angleFor(look.speed, 1); ctx.own(steered);
  const port = parts.port(), round = document.createElement('canvas'), pen = round.getContext('2d'); round.style.borderRadius = '50%'; port.append(round);
  // A finger or the mouse: at the wheel's rim it turns it as a hand would, round its middle; on its middle or at its bottom, and anywhere else, it steers by how
  // far it goes to the side (a pull to the right at the bottom of a real wheel turns it left: nobody means that here). Decided where it touches down.
  const strip = { x: 0, y: 0, width: 1, height: 1 };
  const most = () => (ctx.mode === 'hand' ? HAND_MOST : WHEEL_MOST), wheelAt = () => { if (ctx.mode === 'hand') { const at = rig.seen(camera); return { x: at.x * ctx.width, y: at.y * ctx.height, r: at.radius * ctx.height }; } const at = rig.seen(overEye); return { x: strip.x + at.x * strip.width, y: strip.y + at.y * strip.height, r: at.radius * strip.height }; };
  input.on('down', (pointer) => {
    if (grab) return; pointer.claim('play'); const at = wheelAt(), x = pointer.x - at.x, y = pointer.y - at.y, far = Math.hypot(x, y) / at.r, on = far < 1.3;
    grab = { id: pointer.id, on, x: on ? ctx.runner?.state?.ask ?? 0 : 0, round: on && far > 0.3 && y < Math.abs(x) * 0.9, at, angle: ctx.mode === 'hand' ? hand.wheel : ctx.runner?.state?.wheel ?? 0 }; ctx.cursor('grabbing');
  });
  input.on('move', (pointer) => {
    if (!grab || pointer.id !== grab.id) return; const { dx, dy } = pointer, side = 45 / (0.36 * Math.min(ctx.width, ctx.height)), race = ctx.mode !== 'hand'; let turn = dx * side;
    if (grab.round) {
      // what goes round the middle turns it; what goes sideways straight out from it steers too, so that no pull runs dry
      const x = pointer.x - dx / 2 - grab.at.x, y = pointer.y - dy / 2 - grab.at.y, r = Math.max(grab.at.r * 0.45, Math.hypot(x, y)); turn = (dx * -y + dy * x) / (r * r) / DEG + (dx * x + dy * y) / r * x * Math.abs(x) / (r * r) * side;
    } else if (grab.on) turn = 0.55 * dx / grab.at.r / DEG;
    grab.angle = clamp(grab.angle + turn, -most(), most()); if (race) grab.x = clamp(grab.x + (grab.on ? turn / wide() : dx / (pointer.type === 'mouse' ? ctx.width * REACH.mouse : Math.min(REACH.touch, ctx.width * 0.15))), -1, 1); // (on the wheel it turns as the hand goes; beside it a short way is all of it)
  });
  input.on('up', (pointer) => { if (grab?.id === pointer.id) { grab = null; ctx.cursor(''); } });
  const keys = () => clamp(input.axis('ArrowLeft', 'ArrowRight') + input.axis('KeyA', 'KeyD'), -1, 1);

  audio.cues(CUES); const drive = audio.voice(driving);

  // ---- where things stand in the picture ----
  const free = { x: 0, y: 0, width: 1, height: 1 }; let upright = false;
  { overEye.aspect = 1; const e = 15 * DEG, a = 16 * DEG, far = 7.6, up = 1.66; overEye.fov = 2 * Math.atan(1.78 / far) / DEG; overEye.position.set(-Math.sin(a) * Math.cos(e) * far, up + Math.sin(e) * far, -Math.cos(a) * Math.cos(e) * far); overEye.lookAt(0, up, 0); overEye.updateProjectionMatrix(); overEye.updateMatrixWorld(); pane.position.copy(overEye.position).addScaledVector(overEye.getWorldDirection(new THREE.Vector3()), 16); pane.quaternion.copy(overEye.quaternion); pane.scale.setScalar(2 * 16 * 1.78 / far); pane.renderOrder = -1; }
  const aim = () => { const { x, y, width, height } = hud.free(), at = port.getBoundingClientRect(); Object.assign(free, { x, y, width, height }); upright = ctx.width < ctx.height * 0.85; Object.assign(strip, { x: at.x, y: at.y, width: at.width || 1, height: at.height || 1 }); };

  const { cones: placed } = raceCourse(), { gates, road, start } = course(), length = road.length, look = {}, spot = {}, wheels = { kerb: 0, grass: 0 }, STEP = 2, plan = Array.from({ length: Math.floor(length / STEP) }, (_, k) => { road.at(k * STEP, 0, spot); return [spot.y, spot.x]; });
  // the middle of the way through each gate, where the camera has to look for the next one
  const through = gates.map((gate) => ({ x: gate.y + Math.cos(gate.heading) * gate.to, z: gate.x - Math.sin(gate.heading) * gate.to })), SHOWN = start + 7; // (SHOWN: where the car stands on the start screen, past the start, with its orange behind it)
  let rolled = 0, rested = 0, swing = 0, seen = null, racing = false, told = 0, wrong = false, ready = 0, loud = false, chips = '', next = [], hue = 0, bestLap = Infinity, waiting = null, closes = 0, drop = 1, mapped = false;
  const { route, routeOf } = course(), ahead = (s) => (d) => { route.at(routeOf(s) + d, 0, spot); return { x: spot.y, z: spot.x }; };
  // a large word for a moment; one that waits (the pace of the next lap, after the time of the last) gives way to whatever is said meanwhile
  const say = (text, how = {}, then = null) => { waiting = then && { left: (how.seconds ?? 1.2) + 0.15, ...then }; words.call(text, how); };
  const saying = (dt) => { if (waiting && (waiting.left -= dt) <= 0) { const { text, how } = waiting; waiting = null; words.call(text, how); } };
  // the first words: the frame lets one wait while the count stands in its place
  const first = (phase) => { if (phase === 'countdown' && told < 1) { told = 1; hud.flash(touch ? 'You only steer' : 'You only steer: ← →', { seconds: 2.6 }); } if (phase === 'running' && told < 2) { told = 2; hud.flash('Aim for orange', { seconds: 3.0 }); } };
  // At the end the camera walks round the car from behind it to the picture of the result, at a car's length or more all the way (straight there it would brush the wing).
  const WALK = 2.4, walk = { left: 0, round: 0, out: 0, up: 0, fov: 0, aim: new THREE.Vector3() }, target = new THREE.Vector3(); let walked = false, sunny = 1;
  function goRound(dt) {
    const nose = look.heading, turnTo = (d) => Math.atan2(Math.sin(d), Math.cos(d));
    if (!walked) { walked = true; const x = camera.position.x - look.x, z = camera.position.z - look.z; walk.left = WALK; walk.round = turnTo(Math.atan2(x, z) - nose); walk.out = Math.hypot(x, z); walk.up = camera.position.y; walk.fov = camera.fov; walk.aim.copy(eye.aim).sub(car.root.position); return; }
    walk.left = Math.max(0, walk.left - dt);
  }
  function between() {
    if (walk.left <= 0) return; const k = ease(1 - walk.left / WALK), x = camera.position.x - look.x, z = camera.position.z - look.z, to = Math.atan2(Math.sin(Math.atan2(x, z) - look.heading), Math.cos(Math.atan2(x, z) - look.heading)), from = walk.round * sunny < 0 ? walk.round + 2 * Math.PI * sunny : walk.round;
    const round = look.heading + from + (to - from) * k, out = walk.out + (Math.hypot(x, z) - walk.out) * k; target.copy(eye.aim).sub(car.root.position); target.lerpVectors(walk.aim, target, ease(Math.min(1, (ctx.width < ctx.height ? 4.5 : 2.4) * (1 - walk.left / WALK)))).add(car.root.position); // (it looks at the car early, or the car would leave the picture)
    camera.position.set(look.x + Math.sin(round) * out, walk.up + (camera.position.y - walk.up) * k, look.z + Math.cos(round) * out); camera.fov = walk.fov + (camera.fov - walk.fov) * k; camera.lookAt(target); camera.updateProjectionMatrix();
  }
  // The dial is first seen when the start button has been pressed. Drawn once before that, into one pixel, it is ready then (left out, the picture stood still for a second).
  function warm() {
    const { autoClear, shadowMap } = renderer, shadows = shadowMap.autoUpdate; renderer.autoClear = false; shadowMap.autoUpdate = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, 1, 1); renderer.setViewport(0, 0, 1, 1);
    renderer.render(over, overEye); renderer.setScissorTest(false); renderer.setViewport(0, 0, ctx.width, ctx.height); renderer.autoClear = autoClear; shadowMap.autoUpdate = shadows;
  }
  // The dial's picture: into the lower left corner of the same canvas first, copied out; the race is then drawn over it.
  function dial() {
    const side = Math.round(strip.width), ratio = renderer.getPixelRatio(), n = Math.floor(side * ratio), { shadowMap, domElement } = renderer, shadows = shadowMap.autoUpdate; if (n < 8) return; if (round.width !== n) round.width = round.height = n;
    shadowMap.autoUpdate = false; renderer.setScissorTest(true); renderer.setScissor(0, 0, side, side); renderer.setViewport(0, 0, side, side); renderer.render(over, overEye); pen.drawImage(domElement, 0, domElement.height - n, n, n, 0, 0, n, n);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, ctx.width, ctx.height); shadowMap.autoUpdate = shadows;
  }
  const stand = (k) => { const c = loose.cones[k], o = placed[k]; Object.assign(c, { x: o.x, y: 0, z: o.z, turn: o.turn, body: null, awake: false, down: false }); }; // (a cone that was knocked over stands again before the car comes round)
  // the rows beside the gates count nothing in the rules, so they are knocked over here; they stand again when the car is far away
  const counted = course().cones.length, extras = placed.map((c, k) => k).slice(counted), sizes = { front: SIZE.nose + 0.12, back: -SIZE.tail - 0.12, half: SIZE.half + 0.10 };
  function plough() { const s = Math.sin(look.heading), c = Math.cos(look.heading); let hit = 0; for (const k of extras) { const one = loose.cones[k], o = placed[k]; if (one.down) { if (!one.awake && Math.hypot(o.x - look.x, o.z - look.z) > 60 && (o.x - look.x) * s + (o.z - look.z) * c < 0) stand(k); continue; } const dx = o.x - look.x, dz = o.z - look.z, along = dx * s + dz * c, aside = dx * c - dz * s; if (along < sizes.front && along > sizes.back && Math.abs(aside) < sizes.half) { const out = (aside < 0 ? -1 : 1) * (1.2 + 2 * ((k * 7) % 5) / 5); loose.hitCone(k, look.vx * 0.95 + out * c, look.vz * 0.95 - out * s, { up: 2.2 }); hit++; } } return hit; }
  let showing = '';
  const race = {
    value: 'run', ...GAMES.run, ...games.run, picture: picture('run'), setting: anglesRow(), core, view: viewOf, angles: ANGLES, runOn: true, linger: 1.8, figure: seconds, demo: { skill: 0.9, words: 'Autopilot driving' },
    music: { heat: (s) => Math.min(1, 0.25 + 0.06 * s.streak + (s.lap >= LAPS ? 0.2 : 0)) }, // (a clean row of twelve gates opens the second layer whole, a cone shuts it, the last lap adds to it)
    update: (dt) => steered.frame(performance.now(), dt), input: () => (grab ? { steer: grab.x, feel: feel() } : thumb ? { steer: thumb, feel: feel() } : { ...steered.take(STEP_OF_RULES), feel: feel() }),
    draw({ view, state, events, dt, phase, time }) {
      if (showing !== 'run' || !view) return; const standing = phase === 'start', resting = state.done && phase === 'done', low = upright ? 1 : clamp(0.52 * ctx.height / free.height, 1, 1.6), still_ = calm(); // (low: the picture is a low strip there, so further away)
      carOf(view, look); if (standing) { road.at(SHOWN, 0, spot); look.x = spot.y; look.z = spot.x; look.heading = spot.heading; look.speed = 0; } rolled += look.speed * dt; look.distance = rolled; car.update(look, dt); look.contacts = car.contacts(look.contacts); racing = !standing && !resting;
      for (const one of events) {
        if (one.type === 'cone') { loose.hitCone(one.cone, one.vy, one.vx, { up: 1.9 }); eye.kick(0.45); } else if (one.type === 'stand') stand(one.cone); else if (one.type === 'gate') marks.went(one.gate, true); else if (one.type === 'miss') { if (one.why === 'gate') marks.went(one.gate, false); /* (put back before a gate: that one is the next again, and stays orange) */ }
        else if (one.type === 'back') { ctx.runner.cut(); eye.cut(); if (one.struck) audio.cue('cone', { gain: 0.9, rate: 0.55 }); /* (a dull blow: it came to the barrier) */ } else if (one.type === 'play' && racing) eye.kick(one.to > one.from ? 1 : 0.4);
      }
      if (dt > 0 && racing) { if (side.posts.touch(look, SIZE)) audio.cue('cone', { gain: 0.45, rate: 1.4 }); const many = plough(); for (let k = 0; k < Math.min(3, many); k++) audio.cue('cone', { gain: 0.8, rate: 0.9 + 0.12 * k, delay: 0.03 * k }); if (many) eye.kick(0.4); } side.posts.update(dt);
      // ---- the camera
      if (!resting) { rested = time; walked = false; } else { if (!still_) { goRound(dt); eye.cut(); } }
      if (resting) { sunny = Math.sin(Math.atan2(world.air.way.x, world.air.way.z) - look.heading) > 0 ? 1 : -1; /* (from the side the sun is on) */ eye.near(look, { round: sunny * (0.66 + (still_ ? 0 : 0.10 * Math.sin((time - rested) * 0.2))), out: 6.4 * low * (upright ? 1 : clamp(1.6 * ctx.height / ctx.width, 1, 1.25)), up: 0.85, on: upright ? 0.42 + (0.41 - (free.y + free.height / 2) / ctx.height) * 2 * 6.4 * 1.5 * Math.tan(18 * 1.4 * DEG) : 0.24, along: upright ? 0.1 : sunny > 0 ? 0.2 : 0.72, fov: 36, name: 'rest', tallOut: 1.5, tallFov: 1.4 }, dt); /* (upright: between the time and the lines under it) */ between(); }
      else if (standing) eye.near(look, { round: 0.62 + (still_ ? 0 : 0.08 * Math.sin(time * 0.22)), out: (upright ? 6.0 : 7.2) * low * (upright ? 1 : clamp(1.6 * ctx.height / ctx.width, 1, 1.25)), up: 0.95, on: 0.46, along: upright ? 0.1 : 1.15, fov: 36, name: 'start', tallOut: 1.45, tallFov: 1.4 }, dt); /* (as the other two races show theirs) */
      else { ground(view[10], view[11], wheels); if (phase === 'running' && state.time > 0.8) drop *= Math.exp(-3 * dt); eye.chase(look, ahead(view[10]), dt, { see: state.done ? null : through[state.at], within: upright ? 0.70 : 0.44, rough: Math.max(wheels.kerb, 0.7 * wheels.grass, state.lap === LAPS ? 0.25 : 0), flight: phase === 'countdown' ? 1.6 : 0.9, drop: upright ? drop * (ctx.height < 720 ? 0.1 : 0.8) : 0 }); }
      if (seen !== phase) { if (seen === 'start') eye.cut(); if (phase === 'countdown' && seen !== 'paused') audio.cue('contactor', { gain: 0.7, delay: 0.15 }); seen = phase; aim(); if (phase === 'paused') parts.plan(plan, ((view[10] % length) + length) % length, [], { step: STEP, closed: true }); }
      first(phase); next = core.nextGates(state, 3).map((one) => one.gate); camera.far = 9000; camera.updateProjectionMatrix(); camera.updateMatrixWorld(); marks.update(next, dt, look, still_, racing ? camera.position : null); paintRoad(world, LENS, eye.name === 'chase' ? look.speed : 0, { calm: still_ }); world.update(look, camera, dt); loose.update(look, camera, dt); side.posts.pack(camera); light.update(camera, { sun: world.sun, way: world.air.way, behind: racing, key: world.air.key });
      // ---- the dial. Before the start the wheel swings once by itself, so that one sees what it is and that the rack waits
      let { 8: wheel, 9: column, 16: wide } = view; if (phase !== 'running') steered.forget(); if (phase === 'countdown') { swing += dt; wheel = grab ? grab.x * 40 : thumb ? thumb * 40 : keys() ? keys() * 20 : still_ ? 0 : 16 * Math.sin(Math.min(1, swing / 2) * 2 * Math.PI); hand.column = lash(hand.column, wheel, wide); column = hand.column; } else { swing = 0; hand.column = column; }
      const now = playOf(state.play); if (hue !== now.deg) { hue = now.deg; rig.tone(now.tone); words.set(now.deg); } rig.set(wheel, column, wide);
      // ---- what one hears
      if (phase === 'running' || phase === 'countdown') { loud = true; ready = Math.min(1, ready + dt / 1.1); drive.set({ speed: look.speed, push: Math.max(0, view[12]), brake: Math.max(0, -view[12]), slip: { front: look.scrub[0], rear: look.scrub[2] }, turn: view[6] / 30, surface: { grass: wheels.grass, gravel: 0 }, kerb: wheels.kerb, ready, level: state.lap === LAPS ? 1.15 : 0.92 }); } else { if (loud) drive.set({ rest: true }); loud = false; }
      if (!racing) return; const added = core.CONE_COSTS * state.hits + core.MISS_COSTS * state.missed - core.CLOSE_GIVES * state.near; saying(dt);
      parts.clock(Math.max(0, state.time + added)); parts.lap(clamp(state.lap, 1, LAPS), LAPS, state.share, 'Lap'); parts.speed(Math.min(core.SHOWN_MOST, shown(look.speed))); parts.gauge({ value: onRing(wheel, wide), play: GAP(wide), word: `Free play ${now.short}` }); parts.steer(clamp(phase === 'countdown' ? wheel / 40 : state.ask ?? 0, -1, 1)); if (!hud.root.hasAttribute('data-standing')) { if (!mapped) { mapped = true; parts.map.set(plan, { step: STEP, closed: true }); } parts.map.at(((view[10] % length) + length) % length, look.heading); }
      const say_ = [state.hits && { text: `${state.hits} cone${state.hits > 1 ? 's' : ''} +${core.CONE_COSTS * state.hits} s` }, state.missed && { text: `${state.missed} missed +${core.MISS_COSTS * state.missed} s` }, state.near && { text: `${state.near} close \u2212${(core.CLOSE_GIVES * state.near).toFixed(1)} s`, calm: true }].filter(Boolean), key = say_.map((one) => one.text).join(); if (key !== chips) { chips = key; parts.chips(say_); }
    },
    render({ renderer }) {
      if (racing && showing === 'run') { film(renderer, 0.95); dial(); film(renderer, FILM); } renderer.render(scene, camera); if (racing && showing === 'run') sweep.draw(camera, look, { quick: eye.quick });
    },
    facts: (state) => [[`${clamp(state.lap, 1, LAPS)}/${LAPS}`, 'Lap'], [(state.time + core.CONE_COSTS * state.hits + core.MISS_COSTS * state.missed - core.CLOSE_GIVES * state.near).toFixed(1), 'Seconds'], [state.hits, 'Cones']],
    react: {
      gate: ({ clean, streak }) => (clean ? { sound: 'gate', rate: NOTES[Math.min(NOTES.length - 1, Math.floor((streak - 1) / 3))] } : null),
      cone: ({ counts }) => { closes = 0; if (counts) hud.flash('Cone +2 s', { seconds: 1.0, kind: 'miss', speak: false }); return { sound: 'cone', gain: 1.1, hit: counts }; },
      close: () => { closes = Math.min(8, closes + 1); hud.flash('Close \u22120.2 s', { seconds: 0.8, kind: 'good', speak: false }); return { sound: 'close', rate: 1 + 0.05 * closes }; },
      miss: ({ why, counts }) => { closes = 0; hud.flash(`${why === 'off' ? 'Off course' : 'Missed gate'}${counts ? ' +10 s' : ''}`, { seconds: 1.6, kind: 'miss' }); return { sound: 'miss', hit: counts }; },
      play: ({ from, to }) => { waiting = null; words.changed(to, to > from); return { sound: to > from ? 'opens' : 'closes', gain: 0.75 + 0.05 * to }; },
      knock: ({ size, speed, change }) => (change ? null : { sound: 'gap', gain: 0.22 + 0.7 * size * (0.5 + 0.5 * speed), rate: 1.25 - 0.3 * size }),
      lap: ({ lap, total }) => { const apart = total - bestLap, before = bestLap < Infinity; bestLap = Math.min(bestLap, total); if (lap < LAPS) say(total.toFixed(2), { small: before ? `${signed(apart)} s` : `lap ${lap}`, seconds: 1.5 }, { text: lap + 1 === LAPS ? 'Last lap' : 'Faster', how: { small: lap + 1 === LAPS ? 'flat out' : `lap ${lap + 1}`, seconds: 1.1 } }); return { sound: 'line', rate: apart < 0 || !before ? 1 : 0.84 }; },
      finish: () => { waiting = null; words.call('Finish', { seconds: 1.4 }); return { sound: 'line', rate: 1.26 }; },
    },
    outcome({ laps, best, close, cost, top, clean, ended }) {
      const worst = cost.indexOf(Math.max(...cost)), lost = cost[worst], at = playOf(core.SETTINGS[worst]).text, text = ended !== 'finished' ? 'Time is up.' : clean ? 'No cone, no gate missed.' : lost > 0 && lost >= 0.6 * (cost[0] + cost[1] + cost[2]) ? `Most was lost at ${at} of free play. Turn sooner there.` : 'Look at the next orange gate, not at the cones.';
      // (each lap with what fell in it: its time has the penalties in it already, so the three make up the time above them)
      const fell = (one) => `${one.cones ? `, ${one.cones} cone${one.cones > 1 ? 's' : ''}` : ''}${one.missed ? `, ${one.missed} missed` : ''}`, rows = laps.map((one, k) => ({ name: `Lap ${one.lap}${fell(one)}`, value: one.total.toFixed(2), me: k === best }));
      return { text, rows, facts: lost > 0 ? core.SETTINGS.map((deg, k) => [`${cost[k]} s`, `Lost at ${deg}°`]) : [[close, 'Close passes'], [Math.round(Math.min(core.SHOWN_MOST, top)), 'Top km/h']] };
    },
  };

  const order = core.BY_HAND.order, byHand = {
    value: 'hand', ...GAMES.hand, ...games.hand, picture: picture('hand'), free: true, setting: { name: 'play', label: 'Free play', value: core.BY_HAND.first, options: order.map((value) => ({ value, label: PLAYS[value].text.replace('a', 'A') })) }, get state() { return hand; },
    update(dt) {
      const way = keys(), to = grab ? clamp(grab.angle, -HAND_MOST, HAND_MOST) : thumb ? thumb * HAND_MOST : way ? clamp(hand.wheel + way * 70 * dt, -HAND_MOST, HAND_MOST) : hand.wheel, knock = core.turnByHand(hand, to, play, dt); if (knock) ctx.event(knock);
    },
    // before it is touched it turns by itself, slowly, and the rack can be seen to wait
    draw({ phase, time, dt }) {
      if (phase === 'start') { hand.wheel = calm() ? 0 : 34 * Math.sin(time * 0.75); hand.column = lash(hand.column, hand.wheel, core.degrees(play)); } const now = PLAYS[play]; rig.tone(now.tone); hue = 0; words.set(now.deg); rig.set(hand.wheel, hand.column, now.deg); camera.updateMatrixWorld(); marks.update([], dt); paintRoad(world, LENS, 0, { calm: true }); world.update(still, camera, dt); loose.update(still, camera, dt); side.posts.pack(camera); car.root.position.set(HAND.x, 0, HAND.z); light.update(camera, { sun: world.sun, way: world.air.way });
      if (phase === 'running') { const deg = (v) => `${Math.abs(v).toFixed(0)}°`; parts.figure(Math.round(Math.abs(hand.wheel)), '°', 'Wheel'); /* (a number: words would be thrown in anew at every change) */ parts.plates('Rack', deg(hand.column), `Free play ${now.short}`); }
    }, react: race.react, render: race.render,
  };
  const NOT_HERE = ['ArrowUp', 'ArrowDown', 'KeyW', 'KeyS', 'Space']; // (who looks for a pedal is told once)
  input.on('key', (code) => { if (ctx.mode === 'hand') { if (code === 'Space') { play = core.nextByHand(play); hud.flash(`Free play ${PLAYS[play].text}`); } } else if (!wrong && ctx.phase === 'running' && NOT_HERE.includes(code)) { wrong = true; hud.flash('You only steer', { seconds: 1.8 }); } });
  const front = () => { if (ctx.mode === 'hand') { const at = (x, y, z) => new THREE.Vector3(HAND.x + HAND.scale * x, HAND.scale * y, HAND.z + HAND.scale * z); ctx.place(ctx.fit({ box: new THREE.Box3(at(-1.5, 0.1, -0.9), at(1.5, 3.3, 1.2)), yaw: 180 - 18, pitch: 12, fill: 1.0 })); } };

  const build = (...what) => withFilm(renderer, FILM, () => compileUntil(renderer, ctx.signal, ...what));
  await Promise.race([build(sweep.scene, sweep.camera).catch(() => {}), new Promise((yes) => setTimeout(yes, 6000))]);
  return { film: FILM,
    modes: [race, byHand], get state() { return hand; }, // (what a test reads while the wheel is turned by hand)
    async mode(value) {
      // (while the other game's picture is still being prepared, the one that was there stays)
      const large = value === 'hand'; grab = null; if (parts.look) parts.look.steers = !large; if (!large) { await build(scene, camera); await build(over, overEye); await build(rig.root, overEye, over); if (ctx.signal.aborted) return; }
      showing = large ? 'hand' : 'run'; stage.centered = !large; parts.dial(!large); parts.map.el.hidden = large; hand = core.newHand(); (large ? scene : over).add(rig.root); rig.root.position.set(large ? HAND.x : 0, 0, large ? HAND.z : 0); rig.root.scale.setScalar(large ? HAND.scale : 1); rig.scale(large ? 90 : 45); car.root.visible = marks.root.visible = !large; rig.set(0, 0); eye.cut();
      if (large) { marks.reset(); loose.reset(); side.posts.reset(); camera.fov = 30; camera.near = 0.2; camera.far = 9000; camera.updateProjectionMatrix(); front(); await build(scene, camera); }
      else { camera.near = 0.08; camera.far = 9000; aim(); eye.start({ x: 0, z: 0, heading: 0 }); withFilm(renderer, FILM, warm); }
    },
    enter() { aim(); front(); },
    resize() { aim(); if (ctx.mode === 'hand') front(); },
    again() { told = 0; wrong = false; if (ctx.mode === 'hand') play = PLAYS[ctx.setting] ? ctx.setting : core.BY_HAND.first; grab = null; thumb = 0; landing = null; steered.forget(); rolled = swing = ready = closes = 0; hue = 0; drop = 1; chips = '-'; waiting = null; mapped = false; hand = core.newHand(); loose.reset(); marks.reset(); side.posts.reset(); car.reset(); eye.cut(); if (ctx.phase === 'countdown' || ctx.phase === 'start') seen = null; },
    dispose() { drive.made?.stop?.(); },
  };
}
