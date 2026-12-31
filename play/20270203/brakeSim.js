// The brake project's play: one lap in which the visitor only brakes. The rules are brake-core.js; here is what one sees, hears and touches.
// The interface is the races' own (hud.parts, tools/studio-play-20270119/interface.md), with the brake disc itself in the dial, its colour following its heat.
// tools/studio-play-20270119/brakeSim.md
import * as core from './brake-core.js';
import * as THREE from 'three';
import { CAR_SIZE, HALF, KERB, line, roomBeside } from './brake-course.js';
import { createBoards, roadPaint } from './brake-road.js';
import { createEye } from './brake-eye.js';
import { CUES, driving, ground } from './brake-sound.js';
import { createTextures } from './race-material.js';
import { createRaceWorld } from './race-world.js';
import { LOOKS, borrow, loadScenery } from './race-scenery.js';
import { film, withFilm } from './light-film.js';
import { fromLine } from './race-scenery-course.js';
import { beginWorld, buildWorld } from './race-scenery-steps.js';
import { compileUntil } from './drive-warm.js';
import { clock as timeOf } from './look-a.js';
import { BLUE, MIRROR, createCarLight } from './race-car-light.js';
import { createRaceCar, loadCarShade } from './race-car-real.js';
import { createDiscInset, loadBrakeParts } from './race-insets.js';
import { RUSH, createPosts, createSweep, paintRoad } from './race-rush.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, lerpAt = (list, x) => { let k = 0; while (k < list.length - 2 && x > list[k + 1][0]) k++; const [a, p] = list[k], [b, q] = list[k + 1]; return mix(p, q, clamp((x - a) / (b - a))); };
// The disc's temperature is never shown as a number. glow: 0 to 1 for the disc's colour; share: its place on the gauge, whose left end is the air's temperature.
const glowOf = (heat) => lerpAt([[23, 0], [220, 0.05], [350, 0.36], [450, 0.60], [565, 0.86], [700, 1]], heat), TOP = 640, shareOf = (heat) => clamp((heat - core.AMBIENT) / (TOP - core.AMBIENT));
// the large word by how it ended
const NAMES = { off: 'OFF TRACK', overheated: 'TOO HOT', stopped: 'STOPPED', slow: 'TIME UP' };
const WORDS = { cold: 'Cold', band: 'Just right', warm: 'Getting hot', hot: 'Too hot' };
const V = Object.freeze({ x: 0, y: 1, heading: 2, speed: 3, steer: 4, heat: 5, pedal: 6, way: 7, braking: 8, side: 9, pull: 10, slide: 11, bite: 12, hot: 13, throttle: 14, across: 15 });
const LIVE = 1.35, REPLAY = Object.freeze({ before: 0.55, after: 0.75 }); // s: how long one sees the car leave the road, and what is shown again

// the land needs no picture: it is made while they come, or before, when somebody stands at the machine (frame.js)
const plain = ({ lowTier, width, height }) => lowTier || Math.min(width, height) < 500, courseOf = (field, road) => () => Object.assign(fromLine(road, { half: HALF, kind: 'brake', cones: field.cones, kerbs: field.kerbs, kerb: KERB, room: field.rooms, gravel: field.gravel }), { walls: field.walls, coarse: 1.6 }); // (coarse: the land's grid widens sooner with the distance, because this lens sees more of it)
export const early = (given) => beginWorld({ renderer: given.renderer, course: courseOf(core.field(), line()), simple: plain(given), signal: given.signal, hurry: given.hurry });

export async function create(ctx) {
  const { renderer, hud, input, audio } = ctx, touch = matchMedia('(pointer: coarse)').matches, simple = plain(ctx), { stage } = ctx, { camera, scene } = stage, { parts } = hud;
  // ---- what there is to see ----
  const breathe = async (share) => { ctx.progress(share); await new Promise((yes) => { let done = false; const go = () => { if (!done) { done = true; yes(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 60); }); if (ctx.signal.aborted) throw new DOMException('left', 'AbortError'); }; // (the page goes on moving while the land is laid out)
  const field = core.field(), road = line(), length = road.length, bends = field.zones.length, textures = ctx.own(createTextures()); ctx.progress(0.05);
  const course = courseOf(field, road), begun = ctx.early?.simple === simple ? ctx.early : ctx.own(early(ctx));
  const [pictures, shade, brake] = await Promise.all([loadScenery({ signal: ctx.signal, simple }), loadCarShade({ signal: ctx.signal }).catch((error) => { if (ctx.signal.aborted) throw error; return null; }), loadBrakeParts({ signal: ctx.signal })]); ctx.own(pictures); ctx.own(brake); await breathe(0.3);
  // The races' own landscape round this course; of their first world only what moves: cones, smoke, tyre marks. Left out of it are boards that look like those for braking.
  const land = ctx.own(await buildWorld({ begun, renderer, textures, pictures, course, extra: roadPaint(field.zones), simple, scene, plan: { boards: false }, breathe: (u) => breathe(0.3 + 0.55 * u) }));
  const loose = ctx.own(createRaceWorld({ renderer, textures, course: { kind: 'brake', line: road, half: HALF, cones: field.cones, gates: [], poles: [], rubber: false }, simple, scene: new THREE.Scene() })); land.group.add(borrow(loose));
  const boards = ctx.own(createBoards(field, { anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) })); land.group.add(boards.root); const posts = ctx.own(createPosts(field.posts)); land.group.add(posts.root); await breathe(0.88);
  const car = ctx.own(createRaceCar({ textures, shade, simple, fine: false, sky: { texture: land.environment.texture, strength: MIRROR } })), light = ctx.own(createCarLight(car, { flap: BLUE })); scene.add(car.root, light.root); ctx.parts = { land, car, light }; car.fitBrakes(brake);
  const disc = ctx.own(createDiscInset({ brake, textures, environment: loose.environment.texture })), eye = createEye(camera, { calm: () => ctx.reducedMotion }); const sweep = ctx.own(createSweep(renderer, RUSH.brakeSim, { calm: () => ctx.reducedMotion, simple, low: ctx.lowTier })); await breathe(0.92);
  audio.cues(CUES); const drive = audio.voice(driving);

  // ---- the interface ----
  let finger = null, under = false; const press = { down: (p) => { finger = { from: p.startY ?? p.y, y: p.y }; }, up: () => { finger = null; } };
  hud.keys([[['Space'], 'Brake'], [['Mouse'], 'Hold']]); stage.centered = true;
  // the thumb's pedal: how far it is pressed is a pull from the middle of it
  hud.onThumbs = ({ brake: thumb }) => { if (thumb > 0) { if (!under) { under = true; press.down({ y: 0 }); } if (finger) finger.y = Math.max(-15, 170 * (thumb - 0.68)); /* (low on the plate, on its word, he brakes at 0.6 all the same: less does not make a corner) */ } else if (under) { under = false; press.up(); } };
  const band = core.BAND.map(shareOf), label = `${core.BAND.join('–')}°C`, port = parts.port(), round = document.createElement('canvas'), pen = round.getContext('2d'); round.style.borderRadius = '50%'; port.append(round); let side = 0;
  // the map: the road every two metres; the places to brake only as far as it draws the road (a zone of another stretch would lie loose in it)
  const every = Math.max(1, Math.round(2 / road.step)), way = road.points.filter((_, k) => k % every === 0), step = length / way.length; let mapped = false;
  const standing = () => hud.root.hasAttribute('data-standing') && hud.state !== 'paused';
  // The dial's picture: the disc is drawn into the corner of the same canvas first and copied out; the road is then drawn over it.
  function dial() {
    if (!side) side = Math.round(port.getBoundingClientRect().width); const ratio = renderer.getPixelRatio(), n = Math.floor(side * ratio), { domElement } = renderer; if (n < 8) return; if (round.width !== n) round.width = round.height = n;
    disc.render(renderer, { x: 0, y: innerHeight - side, width: side, height: side }, { round: side / 2, dark: 1 }); pen.clearRect(0, 0, n, n); pen.drawImage(domElement, 0, domElement.height - n, n, n, 0, 0, n, n);
  }

  // Anywhere on the picture is the pedal too: hold, pull down for more, up for less.
  const off = [input.on('down', (p) => { if (finger || p.button > 0) return; p.claim('play'); press.down(p); finger.id = p.id; }), input.on('move', (p) => { if (finger?.id === p.id) finger.y = p.y; }), input.on('up', (p) => { if (finger?.id === p.id) finger = null; }),
    input.on('key', (code) => { if (!wrong && ctx.phase === 'running' && NOT_HERE.includes(code)) { wrong = true; hud.flash('You only brake', { seconds: 1.8 }); } })]; // (who tries to steer is told once)
  const keyed = () => input.down('Space') || input.down('ArrowDown') || input.down('KeyS'), held = () => !!finger || keyed();

  // ---- one run, as it is drawn ----
  const pose = { x: 0, z: 0, heading: 0, speed: 0, distance: 0, steer: 0, handWheel: 0, ax: 0, ay: 0, heat: 0, stop: 0, vx: 0, vz: 0, scrub: [0, 0, 0, 0], contacts: null };
  const HOLD = touch ? 'Hold Brake: warm the disc' : 'Hold Space: warm the disc', NOT_HERE = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'KeyA', 'KeyD', 'KeyW'], short = () => ctx.width < ctx.height && ctx.height < 720; // (a short phone: the camera has less way to drop)
  let wrong = false, drop = 0, tape = [], hits = [], over = null, replay = null, told = 0, smoky = [0, 0], turnBy = 0, cold = 0, nag = -9, spot = null, replaying = false, clock = 0, rest = null, loud = false, seen = null, ready = 0, wheels = undefined, passed = 0;
  const at = {}, ahead = (way) => (d) => road.sample(way + d, 0, at);
  const upright = (index) => { const c = loose.cones[index], o = field.cones[index]; Object.assign(c, { x: o.x, y: 0, z: o.z, turn: o.turn, body: null, awake: false, down: false }); };

  // the numbers of one moment -> the car as the scene wants it
  function take(v) {
    const h = v[V.heading], c = Math.cos(h), s = Math.sin(h), speed = v[V.speed], side = v[V.side];
    pose.x = v[V.x]; pose.z = -v[V.y]; pose.height = 0; pose.heading = h + Math.PI / 2; pose.speed = speed; pose.distance = v[V.way]; pose.steer = v[V.steer]; pose.handWheel = v[V.steer] * 3.4;
    pose.ay = v[V.pull]; pose.ax = v[V.throttle] * core.pullAt(speed) - v[V.braking]; pose.heat = glowOf(v[V.heat]); pose.stop = v[V.pedal] > 0.04 ? 1 : 0; pose.vx = speed * c - side * s; pose.vz = -(speed * s + side * c);
    const slide = clamp(v[V.slide]) * clamp(speed / 3), brakes = clamp((v[V.braking] - 6.5) / 6) * clamp(speed / 5) * 0.24; pose.scrub[0] = pose.scrub[1] = Math.max(slide, brakes); pose.scrub[2] = pose.scrub[3] = Math.max(slide * 0.85, brakes * 0.5);
  }
  function show(v, dt, still) {
    take(v); car.update(pose, dt); pose.contacts = car.contacts(pose.contacts || undefined);
    // a disc that is far too hot smokes at the wheel
    const smoke = clamp((v[V.heat] - 470) / 110); if (dt > 0 && smoke > 0) [0, 1].forEach((k) => { smoky[k] += dt * 9 * smoke; while (smoky[k] > 1) { smoky[k] -= 1; const p = pose.contacts[k]; loose.smokeAt(p.x, p.z, pose.vx, pose.vz, 0.16 + 0.26 * smoke); } });
    if (still) pose.scrub.fill(0);
  }
  const free = () => { eye.frame = { ...hud.free(), canvas: innerHeight }; };
  // Where the replay's camera stands: beside the road a little further on, in front of the barrier, where no board hides the car from it while it leaves the road. moments: the tape.
  function beside(way_, across, moments) {
    const out = Math.sign(across) || 1, cars = moments.map(({ v }) => ({ x: v[V.x], z: -v[V.y] })), last = cars.at(-1), things = [...field.boards, ...field.chevrons, ...field.posts]; let best = null, least = Infinity;
    for (const side of [out, -out]) for (let d = 6; d <= 26; d += 2) for (const before of [1.2, 2.6]) {
      const s = way_ + d, room = roomBeside(s, side); if (room - before < HALF + 0.8) continue; const p = road.sample(s, side * (room - before), {}); let worth = side === out ? 0 : 0.6;
      for (const c of cars) { const dx = c.x - p.x, dz = c.z - p.z, far = Math.hypot(dx, dz) || 1; if (far < (camera.aspect < 1 ? 7 : 4)) worth += 1; for (const b of things) { const along = ((b.x - p.x) * dx + (b.z - p.z) * dz) / far, off_ = Math.abs((b.x - p.x) * dz - (b.z - p.z) * dx) / far; if (along > -0.6 && along < far && off_ < 1.0) worth += 1.5 / cars.length + (along < 2 ? 1 : 0); } }
      worth += Math.abs(Math.hypot(last.x - p.x, last.z - p.z) - 9) * 0.05; if (worth < least) { least = worth; best = p; }
    }
    best ||= road.sample(way_ + 13, out * (HALF + 1), {}); return { x: best.x, y: 1.15, z: best.z };
  }
  // From which side the resting car is seen best: the camera stands in front of the barrier, nothing stands between it and the car, and where there is a choice the sun shines on that side.
  const near = (x, z, about) => { let best = Infinity, found = null; for (let d = -14; d <= 14; d += 1) { const p = road.sample(about + d, 0, at), far = (p.x - x) ** 2 + (p.z - z) ** 2; if (far < best) { best = far; found = { s: about + d, across: (x - p.x) * Math.cos(p.heading) - (z - p.z) * Math.sin(p.heading) }; } } return found; };
  function clear(car_, turns, out) {
    const sunny = Math.sin(Math.atan2(land.air.way.x, land.air.way.z) - car_.heading) > 0 ? 1 : -1, rounds = turns.flatMap((a) => [a * sunny, -a * sunny]); let best = rounds[0], most = -9;
    for (const turn of rounds) {
      const a = car_.heading + turn, x = Math.sin(a), z = Math.cos(a), far = out + 0.6; let least = 1.3; for (const c of [...loose.cones, ...field.boards, ...field.chevrons]) { const dx = c.x - car_.x, dz = c.z - car_.z, along = dx * x + dz * z; if (along < 0.4 || along > far) continue; least = Math.min(least, Math.abs(dx * z - dz * x)); if (c.stripes || c.hand) least = Math.min(least, 0.36 * Math.hypot(dx - x * out, dz - z * out)); } // (nor does a board stand large in front of the camera)
      const stood = near(car_.x + x * out, car_.z + z * out, car_.distance), spare = roomBeside(stood.s, Math.sign(stood.across) || 1) - Math.abs(stood.across); least += Math.min(0, 2 * (spare - 0.6)); if (least > most + 0.05) { most = least; best = turn; }
    } return best;
  }

  function again() { wrong = false; drop = 1; tape = []; hits = []; over = replay = spot = rest = null; told = clock = 0; cold = nag = -9; finger = null; under = false; smoky = [0, 0]; ready = passed = 0; loose.reset(); boards.reset(); posts.reset(); car.reset(); seen = null; mapped = false; if (eye.name !== 'start') eye.cut(); pose.contacts = null; }

  const play = {
    core, film: LOOKS.golden.film, runOn: true, angles: [V.heading],
    view: (s) => [s.car.x, s.car.y, s.car.heading, s.car.speed, s.steer, s.heat, s.pedal, s.lap * length + s.s, s.braking, s.car.side, s.car.pull, Math.max(s.wide, s.ended === 'off' ? clamp(s.car.speed / 7) * 0.9 : 0), s.bite, s.hot, s.throttle, s.across],
    input: () => ({ hold: held(), pull: finger ? clamp((finger.y - finger.from) / 70, -1, 1) : 0 }),
    enter() { again(); free(); }, again, resize() { side = 0; free(); },
    draw({ view, state, events, dt, time, phase }) {
      free(); clock += dt; const running = phase === 'running' || phase === 'attract', driven = running || phase === 'countdown' || phase === 'paused';
      if (state.done && !over && running) { over = { at: clock, how: state.ended, way: view[V.way], across: state.across }; }
      for (const e of events) if (e.type === 'cone') { loose.hitCone(e.index, e.vx, -e.vy); hits.push({ ...e, at: clock }); } else if (e.type === 'off') audio.cue('knock', { gain: 0.6 });
      // ---- again, from beside the road: the moment it went wrong
      const since = over ? clock - over.at : 0; let v = view, shown = 'live';
      if (over?.how === 'off' && since > LIVE && tape.length > 2) {
        const from = over.at - REPLAY.before, now = Math.min(over.at + REPLAY.after, from + since - LIVE); shown = 'replay';
        if (!replay) { spot = beside(over.way, over.across, tape.filter((one, k) => k % 4 === 0 && one.at >= from && one.at <= over.at + REPLAY.after)); replay = { hits: hits.filter((h) => h.at > from) }; for (const h of replay.hits) upright(h.index); boards.reset(); posts.reset(); if (running && phase === 'running') hud.flash('Replay', { seconds: 1.1, speak: false }); }
        let k = tape.length - 1; while (k > 0 && tape[k].at > now) k--; const a = tape[k], b = tape[Math.min(tape.length - 1, k + 1)], u = b.at > a.at ? clamp((now - a.at) / (b.at - a.at)) : 0; v = a.v.map((x, i) => (i === V.heading ? x + Math.atan2(Math.sin(b.v[i] - x), Math.cos(b.v[i] - x)) * u : mix(x, b.v[i], u)));
        while (replay.hits.length && replay.hits[0].at <= now) { const h = replay.hits.shift(); loose.hitCone(h.index, h.vx, -h.vy); } // (the car stands still at the end; cones and smoke go on)
      } else if (running && dt > 0) { tape.push({ at: clock, v: view.slice() }); while (tape.length > 2 && tape[0].at < clock - 4) tape.shift(); }
      replaying = shown === 'replay' && phase !== 'done'; show(v, dt, shown === 'replay' && since > LIVE + REPLAY.before + REPLAY.after);
      if (over?.how === 'off' && dt > 0) { if (boards.touch(pose, CAR_SIZE)) ctx.audio.cue('cone', { gain: 0.8, rate: 0.62 }); if (posts.touch(pose, CAR_SIZE)) ctx.audio.cue('cone', { gain: 0.45, rate: 1.3 }); } boards.update(dt); posts.update(dt);
      // ---- the camera
      if (replaying) eye.beside(spot, pose, dt);
      else if (phase === 'done' && over) { rest ??= clear(pose, over.how === 'overheated' ? [0.95, 0.75] : over.how === 'finished' ? [0.66, 0.85, 0.45] : [0.8, 1.05, 2.05, 2.35], over.how === 'overheated' ? 3.3 : 4.6); eye.near(pose, over.how === 'overheated' ? { called: 'hot', round: rest, out: 3.3, up: 0.58, on: 0.40, along: 0.62, wide: 2.5, high: 1.12, drift: 0.12, time, seconds: 1.6 } : { called: 'rest', round: rest, out: 5.0, up: over.how === 'finished' ? 0.8 : 1.45, on: 0.55, along: over.how === 'finished' ? 0.25 : 0.42, wide: over.how === 'finished' ? 3.9 : 4.2, high: 1.76, drift: 0.12, time, seconds: 1.6 }, dt); }
      else if (!driven && !over) eye.near(pose, { called: 'start', round: 0.74, out: 5.0, up: 0.72, on: 0.55, along: 0.32, wide: 3.9, high: 1.76, drift: 0.1, time }, dt);
      else { const upright = ctx.width < ctx.height; if (upright && phase === 'countdown' && eye.name === 'start') eye.cut(); if (phase === 'running' && state.time > 0.8) drop *= Math.exp(-3 * dt); eye.chase(pose, state.ended === 'off' ? null : ahead(v[V.way]), dt, { seconds: phase === 'countdown' ? 1.6 : 0.9, drop: upright ? drop * (short() ? 0.1 : 0.95) : 0 }); } // (on a phone the car stands below the figure that counts, and no flight carries it through there)
      camera.updateMatrixWorld(); paintRoad(land, RUSH.brakeSim, eye.name === 'chase' ? v[V.speed] : 0, { calm: ctx.reducedMotion }); land.update(pose, camera, dt); loose.update(pose, camera, dt); boards.pack(camera, pose); posts.pack(camera); light.update(camera, { sun: land.sun, way: land.air.way, behind: driven && !replaying && !(phase === 'done'), key: land.air.key });
      // ---- the disc, its gauge, the pedal, the map
      turnBy += dt * Math.min(v[V.speed] / 0.23, 7.5); const heat = view[V.heat], share = over?.how === 'finished' ? 1 : view[V.way] / length; disc.set({ heat: glowOf(heat), turn: turnBy });
      if (seen !== phase) { if (phase === 'countdown' && seen !== 'paused') audio.cue('contactor', { gain: 0.7, delay: 0.15 }); seen = phase; if (phase === 'countdown') hud.flash(HOLD, { seconds: 4.2 }); if (phase === 'start') eye.cut(); if (phase === 'paused') parts.plan(way, view[V.way] % length, [], { step }); }
      if (!hud.root.hasAttribute('data-standing')) {
        if (!mapped) { mapped = true; parts.map.set(way, { step, closed: true, zones: field.zones.map((z) => [z.from, z.to]) }); } parts.points(state.score); parts.clock(state.time); parts.lap(clamp(state.grades.length + 1, 1, bends), bends, share, 'Corner'); parts.speed(core.dial(v[V.speed])); parts.pedals(0, state.done ? 0 : view[V.pedal]);
        parts.gauge({ value: shareOf(heat), band, label, word: WORDS[state.where], tone: { band: 'good', hot: 'bad' }[state.where] || '' }); parts.map.at(share * length, pose.heading);
      }
      if (phase !== 'running' && phase !== 'countdown') { if (loud) drive.set({ rest: true }); loud = false; return; }
      // ---- what one hears: the drive wakes during the count; a braking board that goes by is heard as well as seen
      const { length: many } = field.boards; if (shown === 'live' && !over) while (passed < many && field.boards[passed].s < v[V.way]) { if (dt > 0 && field.boards[passed].side > 0) audio.cue('pass', { gain: 0.55 * clamp(v[V.speed] / 40), rate: 1 + 0.12 * (3 - field.boards[passed].stripes) }); passed++; }
      loud = true; ready = Math.min(1, ready + dt / 1.1); wheels = ground(field, v[V.way] % length, v[V.across], wheels);
      drive.set({ speed: v[V.speed], push: v[V.throttle], brake: v[V.braking] / core.FULL, slip: { front: pose.scrub[0], rear: pose.scrub[2] }, turn: -v[V.pull] / 30, surface: wheels.surface, kerb: wheels.kerb, ready, level: shown === 'replay' ? 0.7 : 1 });
      // ---- words, only where the picture needs them
      if (nag > 0 && state.where !== 'cold') { if (ctx.time - nag < 1.6) hud.flash(''); nag = -9; } // (warm again: the word goes with its reason)
      if (!state.done && phase === 'running') {
        if (told === 0 && state.time > 1.6) { told = 1; if (heat < core.BAND[0] - 60 && !state.pedal) hud.flash(HOLD, { seconds: 2.4 }); } // (once more for who has not pressed yet)
        const first = field.zones[0]; if (told < 2 && state.s > first.from - state.car.speed * 1.5) { told = 2; hud.flash('Brake on yellow bars', { seconds: 2.2 }); }
        if (told === 2 && state.s > first.from + state.car.speed * 0.42) { told = 3; if (!state.pedal && state.s < first.to) { if (ctx.width > ctx.height) { hud.flash(''); parts.call('Brake', { small: touch ? 'now' : 'hold Space', seconds: 1.1 }); } else hud.flash(touch ? 'Hold Brake now' : 'Hold Space now', { seconds: 1.3, kind: 'miss' }); } } // (who only looks on, and has not pressed four tenths of a second after the first bar, is told once; large where that stands in the sky and not on the road)
      }
    },
    render({ renderer: r, scene: all }) {
      if (!standing()) { film(r, 1.15); dial(); film(r, LOOKS.golden.film); } // (when one stands before it the car has the picture to itself; a disc that was too hot glows in its wheel)
      r.render(all, camera); if (!standing() && !replaying) sweep.draw(camera, pose, { quick: eye.quick });
    },
    facts: (state) => [[state.score.toLocaleString('en-US'), 'Points'], [`${Math.min(state.grades.length + 1, bends)}/${bends}`, 'Corner'], [timeOf(state.time), 'Time']],
    music: { heat: (s) => Math.min(1, 0.05 + (s.where === 'band' ? 0.8 : 0.35) * Math.min(1, Math.max(0, (s.car.speed / core.TOP - 0.62) / 0.3)) + 0.6 * s.hot) }, // (opens on the fast straights, most of all when one brakes in the band from speed)
    react: (e) => {
      if (e.type !== 'cooled') nag = -9; // (another word takes the place of the one about the cold disc)
      if (e.type === 'band') return { sound: 'good' }; // (the dial's own word turns white and says it)
      if (e.type === 'bend') return e.grade === 'perfect' ? { sound: 'good', rate: 1 + 0.06 * Math.min(8, e.streak - 1), flash: ctx.runner?.state.where === 'hot' ? undefined : e.streak > 1 ? `Perfect × ${e.streak}` : 'Perfect', tone: 'good', seconds: 1.1 } : e.grade === 'good' ? { sound: 'good', gain: 0.55, rate: 0.84, flash: e.early ? 'Good: brake later' : 'Good', seconds: e.early ? 1.1 : 0.9 } : e.grade === 'slow' ? { sound: 'tick', flash: 'Too slow', seconds: 1 } : { sound: 'miss', flash: 'Too fast', tone: 'miss', hit: true };
      if (e.type === 'cone') return { sound: 'cone', rate: 0.9 + 0.03 * (e.index % 8), ...(over ? {} : { flash: 'Cone', tone: 'miss', hit: true }) };
      if (e.type === 'hot') return { sound: 'sizzle', flash: 'Too hot: let go', tone: 'miss', hit: true };
      if (e.type === 'cold') { if (ctx.time - cold < 7) return null; cold = nag = ctx.time; return { sound: 'tick', flash: 'Disc is cold: tap' }; }
      if (e.type === 'cooled') return { sound: 'good', gain: 0.35, rate: 0.84 };
      if (e.type === 'crawl') return { sound: 'tick', flash: 'Let go to drive' };
      return { finished: { sound: 'good', rate: 1.26, flash: 'Lap done', tone: 'good' }, off: { sound: 'miss', flash: 'Off the road', tone: 'miss', hit: true }, overheated: { sound: 'sizzle', flash: 'Brakes gone', tone: 'miss', hit: true }, stopped: { sound: 'miss', flash: 'It stopped', tone: 'miss', hit: true }, slow: { sound: 'miss', flash: 'Time up', tone: 'miss' } }[e.type] || null;
    },
    get linger() { const how = ctx.runner?.state.ended; return how === 'off' ? LIVE + REPLAY.before + REPLAY.after + 0.3 : how === 'overheated' ? 2.2 : 1.5; },
    outcome(result) {
      const hand = core.road().corners.find((c) => c.pedal && c.tip > result.distance - 45 && c.tip < result.distance + 12)?.hand;
      const { points: from } = result, number = (v) => v.toLocaleString('en-US'), rows = !result.score && !result.cones ? [] : [{ name: 'Corners', value: number(from.bends) }, { name: 'Disc just right', value: number(from.disc) }, ...(from.lap ? [{ name: 'The lap', value: number(from.lap) }] : []), ...(result.cones ? [{ name: `${result.cones} ${result.cones === 1 ? 'cone' : 'cones'}`, value: `−${number(from.cones)}`, bad: true }] : [])], facts = result.perfect ? [[`${result.perfect}/${bends}`, 'perfect corners']] : [];
      const text = { finished: result.soon >= 3 ? `Too early at ${result.soon} corners. Brake on the last bars.` : result.band < 0.6 ? 'Keep the disc in its band for more points.' : result.perfect < bends ? 'A clean lap. Every corner can be perfect.' : 'Every corner perfect.', off: `Too fast into the ${hand ? `${hand}-hander` : 'corner'}. Brake on the yellow bars.`, overheated: 'The disc got too hot. Let go between the corners.', stopped: 'The car stopped. Brake shorter.', slow: 'Time is up. Brake less, drive more.' }[result.ended];
      return { text, rows, facts, head: result.ended === 'finished' ? timeOf(result.time) : NAMES[result.ended] };
    },
    demo: { skill: 0.85, words: 'Autopilot driving' },
    dispose() { for (const undo of off) undo(); drive.made?.stop?.(); },
  };
  // the shaders of the whole picture, built while the loading picture still moves
  for (const [one, seenBy] of [[scene, camera], [disc.scene, disc.camera], [sweep.scene, sweep.camera]]) await Promise.race([withFilm(renderer, LOOKS.golden.film, () => compileUntil(renderer, ctx.signal, one, seenBy)).catch(() => {}), new Promise((yes) => setTimeout(yes, 8000))]); await breathe(0.99);
  withFilm(renderer, LOOKS.golden.film, () => disc.render(renderer, { x: 0, y: 0, width: 64, height: 64 }, { round: 32, dark: 1 }));
  return play;
}
