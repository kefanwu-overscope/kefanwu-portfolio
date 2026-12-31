// FULL THROTTLE (drive): the scene. The visitor drives the whole car, steering, throttle and brake, against five rivals or against the ghost of the own best lap.
// The rules are in drive-core.js and know nothing of this file. What stands where: tools/studio-play-20270119/drive.md, "The scene"
//   drive-world.js  the landscape, made in steps     drive-field.js  the rivals and the ghost     drive-eyes.js  the cameras     drive-dust.js  marks, smoke, sparks, the line
//   drive-sound.js  what one hears                   drive-hands.js  keys, gamepad, thumbs        drive-screens.js  everything that speaks to the race interface
//   drive-dial.js   the dial                         drive-boards.js the boards before the corners  race-rush.js      the feeling of speed the races share
// A game: the circuit, the car's figures, speeds, times and points are made for play. None of them is a result of the project.
import * as THREE from 'three';
import { createTextures } from './race-material.js';
import { createRaceCar, loadCarShade } from './race-car-real.js';
import { loadScenery } from './race-scenery.js';
import * as core from './drive-core.js';
import * as track from './drive-track.js';
import { beginWorld, buildWorld } from './drive-world.js';
import { compileUntil } from './drive-warm.js';
import { createBoards } from './drive-boards.js';
import { MIRROR, createCarLight } from './race-car-light.js';
import { LOOKS } from './race-scenery.js';
import { film } from './light-film.js';
import { RUSH, createPosts, createSweep, paintRoad } from './race-rush.js';
import { TOP } from './drive-car.js';
import { TEAMS, YOU, createField, lighten, loadCarLists, pressed } from './drive-field.js';
import { createEyes, LEAVES, WATCH } from './drive-eyes.js';
import { createDust } from './drive-dust.js';
import { createSound, heard, hearRivals, pushOf } from './drive-sound.js';
import { createHands } from './drive-hands.js';
import { createLoading, createScreens, loadSheets, timeOf } from './drive-screens.js';

const { PER } = core, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, KEPT = 'arcade.drive.2'; // (a new name: a ghost of the first circuit would drive through the trees of this one)
const FILM = { ...LOOKS.golden.film, white: 1.16 }; // (as in CONE RUSH: one drives away from the sun and under trees more often than in HOT LAP)
const WHEELS = [[0.635, 0.77], [-0.635, 0.77], [0.625, -0.77], [-0.625, -0.77]];
// What the visitor chose stays while the page does, and over a reload where the browser keeps it: the switches, the camera, the ghost of TIME ATTACK.
const keptBefore = () => { try { return JSON.parse(localStorage.getItem(KEPT)) || {}; } catch { return {}; } };
const nth = (n) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

// A place on the road in three.js axes (rules: x along, y to the left, z up).
const threeAt = (way, s, across) => { const p = track.placeAt(way, s, across); return { x: p.y, y: p.z, z: p.x, heading: p.heading, pitch: p.pitch, roll: p.roll }; };
// Slim posts at an even step just outside the kerbs, on both sides: at 110 km/h what stands close beside the road tells the speed. Not on the inside of the corners, where one cuts across. They fall when a car meets them.
const SIZE = { nose: 1.75, tail: 1.45, half: 0.75 }, STEP_POSTS = 8;
function besideRoad(way, simple) { const out = [], step = way.length / Math.round(way.length / (simple ? 12 : STEP_POSTS)); for (const side of [1, -1]) for (let s = side > 0 ? 0 : step / 2; s < way.length - 1; s += step) { const bend = track.read(way, way.bend, s); if (bend * side > 0.012) continue; out.push(threeAt(way, s, side * (track.HALF + track.KERB + 0.55))); } return out; }

// the land needs no picture: it is made while they come, or before, when somebody stands at the machine (frame.js)
export const early = ({ renderer, lowTier, signal, hurry }) => beginWorld({ renderer, simple: lowTier, signal, hurry });

export async function create(ctx) {
  const { scene, camera } = ctx.stage, { renderer, signal, lowTier: simple } = ctx, touch = matchMedia('(pointer: coarse)').matches, calm = () => ctx.reducedMotion;
  const kept = keptBefore(); let ghost = Array.isArray(kept.ghost?.path) ? kept.ghost : null, guided = kept.line ?? true, moused = !!kept.moused, mouseFor = 0, eyeName = kept.eye === 'seat' ? 'seat' : 'chase';
  const keep = () => { try { localStorage.setItem(KEPT, JSON.stringify({ line: guided, moused, eye: eyeName, ghost })); } catch {} };

  // ---------------------------------------------------------------- making it, in steps, behind a picture
  await loadSheets(); if (signal.aborted) throw new DOMException('left', 'AbortError'); const loading = createLoading(ctx.hud.root, { reduced: calm() }); const made = []; const own = (o) => { made.push(o); return o; };
  const leave = () => { loading.remove(); for (const o of made.splice(0).reverse()) o.dispose?.(); };
  const breathe = async (share) => { loading.set(share); await new Promise((yes) => { let done = false; const go = () => { if (!done) { done = true; yes(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 60); }); if (signal.aborted) throw new DOMException('left', 'AbortError'); };
  let world, car, field, dust, eyes, hands, screens, sound, way, boards, light, posts, sweep;
  try {
    let there = 0; const parts = 4, one = async (promise) => { const got = await promise; loading.set(0.04 + 0.30 * ++there / parts); return got; };
    const begun = ctx.early?.simple === simple ? ctx.early : own(early(ctx));
    const [pictures, whole, lists] = await Promise.all([one(loadScenery({ signal, simple })), one(loadCarShade({ signal })), one(loadCarLists({ signal })), one(document.fonts?.load('800 40px Race').catch(() => {}) ?? null)]); own(pictures); await breathe(0.34);
    way = track.road(); await breathe(0.38); const textures = own(createTextures()); await breathe(0.40);
    world = own(await buildWorld({ begun, renderer, textures, pictures, simple, scene, plan: { boards: false }, breathe: (u) => breathe(0.40 + 0.46 * u) })); boards = own(createBoards({ way, ground: world.heightAt, material: world.props.parts[0].material })); scene.add(boards.mesh);
    car = own(createRaceCar({ textures, simple, fine: false, shade: simple ? lighten(whole, lists) : whole, sky: { texture: world.environment.texture, strength: MIRROR } })); await breathe(0.89); light = own(createCarLight(car, { flap: [1.0, 0.56, 0.012] })); scene.add(car.root, light.root); /* (yellow means "you" everywhere in this game: from behind one must find one's own car at once) */ await breathe(0.91);
    field = own(createField({ shade: whole, lists, simple, sunAt: world.sunAt })); scene.add(field.root); await breathe(0.94);
    dust = own(createDust({ noise: textures.noise, ground: world.heightAt, simple })); scene.add(dust.root); posts = own(createPosts(besideRoad(way, simple).filter((p) => boards.boards.every((b) => (b.home.x - p.x) ** 2 + (b.home.z - p.z) ** 2 > 1.6)))); scene.add(posts.root); sweep = own(createSweep(renderer, RUSH.drive, { calm, simple, low: simple, wall: 7.2 }));
    // the shaders of the whole picture, built while the loading picture still moves (the same tone and shadows as the frame will ask for)
    const was = [renderer.toneMapping, renderer.shadowMap.enabled, renderer.shadowMap.type, renderer.toneMappingExposure]; film(renderer, FILM); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; const built = Promise.all([compileUntil(renderer, signal, scene, camera), compileUntil(renderer, signal, sweep.scene, sweep.camera)]); [renderer.toneMapping, renderer.shadowMap.enabled, renderer.shadowMap.type, renderer.toneMappingExposure] = was; await Promise.race([built.catch(() => {}), new Promise((yes) => setTimeout(yes, 8000))]); await breathe(0.99);
  } catch (error) { leave(); throw error; }

  // ---------------------------------------------------------------- places, in three.js axes (rules: x along, y to the left, z up)
  const roadAt = (s, across = 0) => threeAt(way, s, across), STEP_MAP = 2, points = Array.from({ length: Math.floor(way.length / STEP_MAP) }, (_, k) => { const p = roadAt(k * STEP_MAP); return [p.x, p.z]; });
  // posts for whoever watches: outside of the corners, just inside the barrier, at a man's height or lower
  const POSTS = WATCH.map(([s, side, high]) => { const p = roadAt(s, side * (track.wallAt(way, s, side) - 0.9)); return { s, x: p.x, y: world.heightAt(p.x, p.z) + high, z: p.z }; });
  eyes = createEyes(camera, { ground: world.heightAt, road: roadAt, calm: calm(), within(v, s) { const p = track.locate(way, v.z, v.x, s), side = Math.sign(p.across) || 1, most = track.wallAt(way, p.s, side) - 0.55, over = Math.abs(p.across) > most; if (over) { const q = roadAt(p.s, side * most); v.x = q.x; v.z = q.z; } return roadAt(p.s, clamp(over ? side * most : p.across, -track.HALF - track.KERB, track.HALF + track.KERB)).y; } });
  const root = ctx.hud.root;
  screens = createScreens({ root, act: ctx.act, tune: ctx.music, best: (mode) => ctx.best.get(mode), reduced: calm, sound: () => ctx.audio.on, want: { touch: () => touch, camera: () => turnCamera() } }); screens.course(points, STEP_MAP);
  sound = createSound(ctx.audio);
  hands = own(createHands({ input: ctx.input, thumbs: () => screens.hud?.input, shown: (v) => screens.hud?.steer(v), feel: () => screens.hud?.feel, act(name) { if (name === 'camera') turnCamera(); else if (name === 'line') { guided = !guided; keep(); } else if (name === 'start') screens.go(ctx.phase === 'done' ? 'again' : 'start'); else ctx.act[name]?.(); } }));
  function turnCamera() { if (ctx.phase !== 'running' && ctx.phase !== 'countdown') return; eyeName = eyeName === 'chase' ? 'seat' : 'chase'; keep(); }

  // ---------------------------------------------------------------- one picture
  const blank = () => ({ x: 0, y: 0, z: 0, heading: 0, pitch: 0, roll: 0, wheels: 0, rear: 0, heave: 0, dive: 0, lean: 0, travel: [0, 0, 0, 0], turned: [0, 0, 0, 0] }), at = Array.from({ length: 7 }, blank), contacts = WHEELS.map(() => ({ x: 0, y: 0, z: 0 })), pose = { heave: 0, dive: 0, lean: 0, travel: [0, 0, 0, 0], turned: null, pace: [0, 0, 0, 0] }, ears = Array.from({ length: 5 }, () => ({})), BESIDE = { x: 0, z: 0 }, FLIES = { x: 0, z: 0 }, V = new THREE.Vector3(), R = new THREE.Vector3(), F = new THREE.Vector3(), ghostWas = { on: false }, tags = [], chips = { next: 0, list: [] }, owed = new Array(24).fill(0);
  let heat = 0, begun = 0, runOut = 0, ended = 0, post = -1, fresh = true, cutNext = true, waited = 0, scraped = 9, others = [], lastPhase = '', noise = 0, freshRun = true, sunny = 0, saidAt = 0; const clearly = [1, 1, 1, 1, 1, 1], offset = [0, 0]; let jump = true, moved = false, idle = 0; const cut = () => { eyes.cut(); jump = true; };
  const take = (view, k, to) => { const i = k * PER; to.x = view[i + 1]; to.y = view[i + 2]; to.z = view[i]; to.heading = view[i + 3]; to.pitch = view[i + 4]; to.roll = view[i + 5]; to.wheels = view[i + 6]; to.rear = view[i + 8]; to.heave = view[i + 9]; to.dive = view[i + 10]; to.lean = view[i + 11]; for (let q = 0; q < 4; q++) { to.travel[q] = view[i + 12 + q]; to.turned[q] = view[i + 16 + q]; } return to; };
  const flat = (p) => { F.set(Math.sin(p.heading), 0, Math.cos(p.heading)); R.set(-Math.cos(p.heading), 0, Math.sin(p.heading)); }; // forward, and to the right

  // A hit is a jump of the speed, too short for the rules' springs to feel: here the body goes on towards what it has met and swings out on its springs (3 times a second, over in a little more than half a second); the wheels stay on the ground. towards, ahead: which side, plus left and plus forwards.
  const rock = { lean: 0, dive: 0, heave: 0, leans: 0, dives: 0, heaves: 0 }, knock = (hard, towards, ahead) => { rock.leans = clamp(rock.leans + 1.8 * hard * towards, -1.5, 1.5); rock.dives = clamp(rock.dives - 0.9 * hard * ahead, -0.8, 0.8); rock.heaves = Math.min(0.24, rock.heaves + 0.20 * hard); }, swing = (dt) => { for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 240) { const h = Math.min(left, 1 / 240); for (const [at, rate] of [['lean', 'leans'], ['dive', 'dives'], ['heave', 'heaves']]) { rock[rate] += h * (-355 * rock[at] - 12 * rock[rate]); rock[at] += h * rock[rate]; } } };
  function layCar(me, c, dt, phase) {
    const seated = eyeName === 'seat' && (phase === 'running' || phase === 'paused' || phase === 'countdown'); // (from the seat the hands turn less: at full lock a sleeve would cross the picture)
    const still = phase === 'start' || (phase === 'countdown' && freshRun), v = still ? 0 : Math.max(0, c.speed); heat += ((c.brake > 0.3 && v > 9 ? Math.min(1, v / 26) : 0) - heat) * (1 - Math.exp(-dt * (c.brake > 0.3 ? 0.9 : 0.5)));
    // the body on its springs and each wheel by its own turning, as the rules have them, and what a hit adds
    swing(dt); pose.heave = me.heave + rock.heave; pose.dive = me.dive + rock.dive; pose.lean = me.lean + rock.lean; pose.turned = me.turned; for (let k = 0; k < 4; k++) { const [x, z] = WHEELS[k]; pose.travel[k] = pressed(me.travel, k) - rock.heave - rock.dive * z + rock.lean * x; pose.pace[k] = still ? 0 : c.spinning[k] * 0.23; }
    car.update({ x: me.x, z: me.z, heading: me.heading, height: me.y, speed: v, distance: me.rear * 0.23, steer: me.wheels, handWheel: -c.hand * (seated ? 1.25 : 1.78), ax: still ? 0 : c.ax, ay: still ? 0 : c.ay, stop: c.brake > 0.05 || c.back ? 1 : 0, heat: heat * 0.55, pose, look: clamp(-c.hand * 0.35 + me.wheels * 0.5, -0.5, 0.5) }, dt);
    car.root.rotation.set(-me.pitch, me.heading, -me.roll, 'YXZ'); car.root.position.set(me.x, me.y + 0.004, me.z); car.root.updateMatrixWorld(true);
    WHEELS.forEach(([x, z], k) => { V.set(x, 0, z).applyMatrix4(car.root.matrixWorld); contacts[k].x = V.x; contacts[k].z = V.z; contacts[k].y = V.y; });
  }
  // What the tyres leave, wheel by wheel: a black line where one slides or stands, smoke from the heat rubbed into it, earth and grass or stones and dust where it has left the road. k: the car, 0 the visitor's.
  const slides = (c, q) => (c.loads[q] > 60 ? clamp((c.slips[q] - 0.95) * 0.9) * clamp(Math.sqrt(c.loads[q] / 724), 0.3, 1.2) : 0); // (724 N: a quarter of the standing car)
  function leaveTraces(k, me, c, dt, much = 1) {
    if (dt <= 0) return; flat(me); const vx = F.x * c.speed - R.x * c.side, vz = F.z * c.speed - R.z * c.side, quick = Math.min(30, Math.hypot(c.speed, c.side));
    for (let q = 0; q < 4; q++) { const n = 4 * k + q, on = c.on[q], s = slides(c, q), smoke = c.smoke[q], p = contacts[q]; if (k) { const [x, z] = WHEELS[q]; if (on !== 'grass' && on !== 'gravel' && s < 0.04 && smoke < 0.05) { dust.mark(n, 0, 0, 0, 0); continue; } p.x = me.x - R.x * x + F.x * z; p.z = me.z - R.z * x + F.z * z; p.y = me.y + me.pitch * z - me.roll * x; }
      if (on === 'grass' || on === 'gravel') { const stones = on === 'gravel', dug = c.loads[q] > 60 && quick > 2; dust.mark(n, p.x, p.z, me.heading, dug ? (stones ? 0.5 : 0.42) : 0); if (!dug) continue; owed[n] += dt * much * (stones ? 1.3 : 0.9) * Math.max(quick, Math.abs(c.spinning[q]) * 0.23); while (owed[n] > 1) { owed[n] -= 1; dust.puff(stones || q % 2 ? 'dust' : 'earth', p.x, p.y, p.z, vx, vz, stones ? 0.95 : 0.8); dust.clods(p.x, p.y, p.z, vx, vz, stones ? 0.9 : 0.5, stones); } }
      else { dust.mark(n, p.x, p.z, me.heading, on === 'kerb' ? s * 0.5 : s); if (smoke > 0.05) { owed[n] += dt * much * 40 * smoke; while (owed[n] > 1) { owed[n] -= 1; dust.puff('smoke', p.x, p.y, p.z, vx, vz, 0.35 + 0.65 * smoke); } } } }
  }
  // The floor touches where a spring is pressed to its end stop: sparks from under that corner, and one hears it.
  function floor(me, c, dt, loud) {
    scraped += dt; let deep = 0, where = 0; if (c.speed > 9) for (let q = 0; q < 4; q++) if (c.travel[q] > deep && c.on[q] !== 'grass' && c.on[q] !== 'gravel') { deep = c.travel[q]; where = q; } const hard = Math.max(c.speed > 4 ? clamp(c.scrape / 1800) : 0, 0.6 * clamp((deep - 0.046) / 0.006)); /* (the floor on the road; or a spring at its end, when the low edge of the nose brushes it) */ if (dt <= 0 || !hard || scraped < 0.05) return; flat(me); const p = contacts[where], hold = 0.35;
    dust.sparks(p.x * (1 - hold) + me.x * hold, p.y + 0.01, p.z * (1 - hold) + me.z * hold, F.x * c.speed, F.z * c.speed, 0, 0, 0.25 + 0.6 * hard, 0.03); if (scraped > 0.4 && loud) { ctx.audio.cue('scrape', { gain: 0.25 + 0.35 * hard, rate: 1.2 }); hands.shake(0.35, 0.1); } scraped = 0;
  }

  // Round the car, but never through the barrier: where that stands nearer than the camera wants to be, it goes further to the front or the back instead. a: degrees from the nose; side: plus left.
  const room = (c, side) => track.wallAt(way, track.wrap(way, c.s), side) - 0.8 - c.across * side, clear = (c, side, a, out) => { const most = clamp(room(c, side) / out, 0.2, 1), g = Math.asin(most) * 180 / Math.PI; return Math.sin(a * Math.PI / 180) <= most ? a : a > 90 ? 180 - g : g; };
  function look(phase, me, c, dt, real) {
    const layout = screens.layout, low = layout !== 'wide'; eyes.calm = calm(); let moving = null, shows = phase !== 'attract'; /* (shows: the posts beside the road; nobody who stands there, or flies along the grid, wants one before the lens) */ const t = waited;
    // the car beside the words, all of it in the picture: its width is a share of the picture's (start: it stands to the right of the name; result: above the figures at the right, or on a phone between the place and the list)
    const held = (out, share) => clamp(2 * Math.atan(3.4 / share / (ctx.width / ctx.height) / 2 / out) * 180 / Math.PI, 26, 80);
    if (phase === 'start') { const a = calm() ? 46 : 46 + 9 * Math.sin(t * 0.17); eyes.round(me, a, layout === 'tall' ? { out: 6.4, high: 1.15, on: 0.45, fov: held(6.4, 0.80), along: -0.1 } : layout === 'low' ? { out: 5.4, high: 0.95, on: 0.46, fov: held(5.4, 0.44), along: -0.1 } : { out: 5.8, high: 1.04, on: 0.46, fov: held(5.8, 0.41), along: -0.1 }, real); moving = layout === 'tall' ? [0.035, 0.01] : layout === 'low' ? [0.24, -0.05] : [0.255, 0.0]; }
    else if (phase === 'attract') { const s = track.wrap(way, c.s), left = (p) => track.wrap(way, p.s + LEAVES - s); /* (the one the car has not left behind yet) */ if (post < 0 || (left(POSTS[post]) > way.length / 2)) { post = POSTS.reduce((best, p, k) => (left(p) < left(POSTS[best]) ? k : best), 0); cut(); } eyes.beside(me, POSTS[post], dt, { name: `post${post}`, size: layout === 'tall' ? 4.6 : 3.2, fov: [7, layout === 'tall' ? 56 : 40] }); }
    else if (phase === 'countdown' && freshRun && begun < 1.15 && !calm() && screens.mode === 'race') { eyes.grid(me, begun / 1.15, at[1], real, layout); moving = [0, layout === 'tall' ? 0.085 : 0.19]; shows = false; } // (below the figures that count; the posts stand there again once the eye has come down behind the car)
    else if ((phase === 'running' || phase === 'countdown' || phase === 'paused') && !c.over) { if (phase === 'countdown' && freshRun && begun < 2.0 && !calm() && screens.mode === 'race' && layout !== 'tall') shows = false; if (eyeName === 'seat') eyes.seat(me, c, dt, { root: car.root, layout }); else { if (layout === 'tall' && eyes.name === 'grid') eyes.cut(); /* (on a phone the flight would lose the car) */ eyes.chase(me, c, dt, { layout, height: ctx.height, flight: eyes.name === 'grid' ? 0.9 : 0.45, arc: eyes.name === 'grid' ? 3.0 : 0 }); } if (layout === 'tall') moving = [0, eyeName === 'seat' ? -0.10 : -0.084]; if (phase === 'countdown' && freshRun && eyeName !== 'seat') moving = [0, layout === 'tall' ? -0.02 : 0.10]; } // (while it still counts the car stays lower)
    else { // over: from behind it round to its front, on the side the sun is on
      const u = ended; if (!sunny) { sunny = Math.sin(Math.atan2(world.air.way.x, world.air.way.z) - me.heading) > 0 ? 1 : -1; if (room(c, sunny) < 3.6 && room(c, -sunny) > room(c, sunny)) sunny = -sunny; } shows = u < 0.9; /* (no post right before the lens) */ const e = clamp(u / 3.2), k = e * e * (3 - 2 * e), a = 150 - 96 * k + (calm() ? 0 : 7 * Math.sin(Math.max(0, u - 3.2) * 0.3)), tall = layout === 'tall', strip = tall && ctx.height < 700 && screens.mode === 'race', /* (six rows on a short phone leave the car a strip of 60 px) */ out = low ? 6.4 : 6.0;
      eyes.round(me, sunny * clear(c, sunny, calm() ? 54 : a, out), { out, high: 1.2 - 0.2 * k, on: 0.5, fov: 40 + (held(out, strip ? 0.44 : tall ? 0.84 : layout === 'low' ? 0.34 : Math.min(0.385, 0.255 * ctx.width / ctx.height)) - 40) * k, flight: 1.0, along: 0.3 }, phase === 'running' ? dt : real); moving = tall ? [0, (strip ? -0.168 : -0.15) * k] : [(layout === 'low' ? 0.27 : 0.255 + 0.2 * Math.max(0, 1.5 - ctx.width / ctx.height)) * k, (layout === 'low' ? -0.115 : -0.03) * k]; }
    posts.root.visible = shows;
    // where in the picture it stands: it goes there as softly as the camera flies, and at once after a cut
    const w = ctx.width, h = ctx.height, goal = moving || [0, 0], quick = jump || calm() ? 1 : 1 - Math.exp(-5 * real); jump = false; offset.forEach((v, k) => { offset[k] = v + (goal[k] - v) * quick; });
    if (Math.abs(offset[0]) + Math.abs(offset[1]) > 1e-4) camera.setViewOffset(w, h, -offset[0] * w, -offset[1] * h, w, h); else if (camera.view) camera.clearViewOffset();
    car.setDetail(!simple && (phase === 'start' || phase === 'done')); // (where it stands large and one has time to look; the budget has no room for it beside five rivals on the grid)
  }

  // the figures for the interface
  function tell(state, me, c, phase) {
    const run = state.runs[0], race = state.mode === 'race', s = track.wrap(way, c.s), rivals = [], lap = clamp(run.lap || 1, 1, core.LAPS); tags.length = 0;
    const passed = clamp(waited - saidAt, 0, 0.1), w = ctx.width, h = ctx.height; saidAt = waited;
    if (race) state.cars.forEach((o, k) => { if (!k) return; const team = TEAMS[k - 1]; rivals.push({ s: o.s, color: team.color }); const p = at[k], ahead = o.s - c.s; if (phase !== 'running' || state.done || ahead < 2 || ahead > 90 || state.runs[k].finish !== null) { clearly[k] = 1; return; } V.set(p.x, p.y + 1.42, p.z).project(camera); if (V.z > 1 || Math.abs(V.x) > 0.96 || Math.abs(V.y) > 0.92) return; const far = camera.position.distanceTo(V.set(p.x, p.y, p.z)); V.set(p.x, p.y + 1.42, p.z).project(camera); tags.push({ who: k, far, x: V.x * 0.5 + 0.5, y: 0.5 - V.y * 0.5, place: state.order.indexOf(k) + 1, color: team.color, dark: team.name === 'LATE', size: mix(1, 0.62, clamp((far - 8) / 40)), show: clamp((90 - ahead) / 18) * clamp((ahead - 2) / 2) }); });
    else if (ghostWas.on) rivals.push({ s: ghostWas.s, color: '#9fe3ff' });
    // of two that would lie on each other the nearer car's is shown, and none lies on the words at the upper left of a phone; they come and go softly
    tags.sort((a, b) => a.far - b.far).forEach((one, i) => { const box = (o) => 38 * Math.max(0.6, o.size) * (screens.layout === 'wide' ? clamp(w / 1440, 0.72, 1.4) : 1), hid = tags.some((o, j) => j < i && clearly[o.who] > 0.4 && Math.abs(o.x - one.x) * w < 0.55 * (box(o) + box(one)) && Math.abs(o.y - one.y) * h < 0.62 * (box(o) + box(one))) || (screens.layout === 'tall' && one.x * w < 200 && one.y * h - box(one) < 240); clearly[one.who] = clamp(clearly[one.who] + (hid ? -7 : 5) * passed); one.show *= clearly[one.who]; });
    if ((chips.next -= 1) <= 0) { chips.next = 15; const list = []; if (phase === 'running' && !state.done) { if (race && state.place > 1) { const k = state.order[state.place - 2], d = state.cars[k].s - c.s, gap = d / Math.max(9, c.speed); if (state.time > 3 && gap < 9) list.push({ text: gap < 0.15 ? `Level with ${nth(state.place - 1)}` : `${gap.toFixed(1)} s to ${nth(state.place - 1)}`, calm: true }); } else if (race && state.place === 1 && state.time > 3) { const k = state.order[1], gap = (c.s - state.cars[k].s) / Math.max(9, state.cars[k].speed); if (gap < 9) list.push({ text: gap < 0.15 ? 'Level with 2nd' : `2nd is ${gap.toFixed(1)} s behind`, calm: true }); } else if (!race && state.delta !== null && run.began !== null) list.push({ text: `${state.delta < 0 ? '-' : '+'}${Math.abs(state.delta).toFixed(2)} s to the ghost`, calm: state.delta <= 0 }); if (c.tow > 0.4) list.push({ text: 'Tow', calm: true }); } chips.list = list; }
    screens.race({ speed: phase === 'countdown' && freshRun ? 0 : Math.min(TOP, Math.abs(c.speed)), push: phase === 'countdown' && freshRun ? (hands.foot ? 0.35 : 0) : pushOf(c), circle: c.circle, over: Math.max(...c.slips) > 1.3 && c.speed > 2, throttle: c.throttle, brake: c.brake, steer: c.hand, lap, laps: core.LAPS, share: clamp(c.s / (core.LAPS * way.length)), time: race ? run.finish ?? state.time : run.began === null ? 0 : state.time - run.began, place: race ? state.place : null, of: 6, s, heading: me.heading, rivals, tags, chips: taught ? [] : chips.list, wrong: phase === 'running' && state.now.wrong });
  }

  // Who has not moved yet is told how, for what he has in his hand: beside the count, and once more, large, when the others are gone. Who drives with the mouse is told how it steers and brakes. Who pushes against something is told how to get off it.
  const HOW = { keys: ['Hold ↑ to go', 'Hold ↑', 'or the mouse', 'Hold ↓ to back out'], mouse: ['Hold the mouse or ↑ to go', 'Hold the mouse', 'or ↑', 'Pull the mouse back to reverse'], touch: ['Hold GO', 'Hold GO', '', 'Hold BRAKE to back out'] };
  let pushes = 0, aimed = 0, taught = ''; // (it stands where the small tags are)
  function teach(state, c, dt, phase) {
    if (phase === 'running' && c.speed > 4) moved = true;
    const wait = !moved && !state.done && ((phase === 'countdown' && freshRun) || phase === 'running'); const how = HOW[touch ? 'touch' : ctx.input.by === 'mouse' ? 'mouse' : 'keys'];
    const live = phase === 'running' && !state.done, against = live && moved && Math.abs(c.speed) < 1.2 && c.throttle > 0.3 && c.brake < 0.1; pushes = against ? Math.min(1.3, pushes + dt) : live && (c.back || c.speed < 4) ? Math.max(0, pushes - 0.6 * dt) : 0; /* (and it stays for a moment while he backs out) */
    const mouse = live && moved && how === HOW.mouse && !moused && !against; if (mouse) { aimed += Math.abs(c.hand) > 0.3 ? dt : 0; mouseFor += dt; if (aimed > 0.5 || mouseFor > 7) { moused = true; keep(); } }
    screens.hint(taught = wait ? how[0] : pushes > 0.5 ? how[3] : mouse ? 'Move to steer, pull back to brake' : '');
    idle = wait && phase === 'running' && !hands.foot ? idle + dt : 0; if (idle > 1.6) { idle = -1.4; screens.hud.call(how[1], { small: innerWidth < 1200 ? '' : how[2], seconds: 2.0 }); }
  }

  function hear(state, c, dt, phase) {
    const live = phase === 'running' || phase === 'countdown', waiting = phase === 'countdown' && freshRun; camera.getWorldDirection(F); BESIDE.x = -F.z; BESIDE.z = F.x; const l = Math.hypot(BESIDE.x, BESIDE.z) || 1; BESIDE.x /= l; BESIDE.z /= l; FLIES.x = Math.sin(at[0].heading) * c.speed; FLIES.z = Math.cos(at[0].heading) * c.speed;
    const near = live && state.mode === 'race' ? hearRivals(others.map((p, k) => { const o = state.cars[k + 1]; return Object.assign(ears[k], { x: p.x, y: p.y, z: p.z, vx: Math.sin(p.heading) * o.speed, vz: Math.cos(p.heading) * o.speed, speed: waiting ? 0 : o.speed, push: waiting ? 0.1 : pushOf(o) }); }), camera.position, BESIDE, FLIES) : null;
    sound.set({ ...heard(c, { waiting, foot: hands.foot ? 1 : 0, ready: waiting ? clamp(begun / 1.5) : 1 }), level: live ? 1 : 0.5, rest: !live && phase !== 'done', rivals: near });
  }

  // ---------------------------------------------------------------- what happens, seen and heard
  function happened(e, state, phase) {
    const c = state.cars[0], me = at[0], loud = phase === 'running'; if (phase === 'attract') { if (e.type === 'back') cutNext = true; return; } if (e.type === 'back') pushes = 0; screens.event(e); const cue = (name, options) => { if (loud) ctx.audio.cue(name, options); }; flat(me);
    switch (e.type) {
      case 'skill': cue('skill', { rate: 1 + 0.10 * (e.times - 1) }); break; case 'bank': cue('bank'); break; case 'lost': cue('lost'); break;
      case 'split': cue('split', { rate: e.delta !== null && e.delta < 0 ? 1.26 : 1 }); break; case 'lap': cue('lap', { rate: e.best ? 1.26 : 1 }); break; case 'last': cue('last', { delay: 0.35 }); break;
      case 'wrong': cue('wrong'); break; case 'pass': cue('place', { delay: 0.05 }); break; case 'passed': cue('whoosh', { rate: 0.9 }); break;
      case 'rub': cue('rub'); eyes.hit(0.18); hands.shake(0.25); break;
      case 'hit': { cue('hit', { gain: 0.5 + 0.6 * e.hard, rate: 1.15 - 0.3 * e.hard }); if (!calm()) eyes.hit(0.5 + e.hard); hands.shake(0.5 + 0.5 * e.hard, 0.2); const o = at[e.car], ox = o.x - me.x, oz = o.z - me.z, far = Math.hypot(ox, oz) || 1; knock(e.hard, -(ox * R.x + oz * R.z) / far, (ox * F.x + oz * F.z) / far); dust.sparks((me.x + o.x) / 2, (me.y + o.y) / 2, (me.z + o.z) / 2, F.x * c.speed, F.z * c.speed, 0, 0, 0.4 + e.hard * 0.6); break; }
      case 'wall': { cue('wall', { gain: 0.45 + 0.7 * e.hard }); cue('scrape', { gain: 0.35 + 0.4 * e.hard, delay: 0.03 }); if (!calm()) eyes.hit(0.6 + e.hard); hands.shake(1, 0.25); const side = -e.side; knock(e.hard, e.side, 0.3); dust.sparks(me.x + R.x * 0.75 * side, me.y, me.z + R.z * 0.75 * side, F.x * c.speed, F.z * c.speed, -R.x * side, -R.z * side, 0.5 + e.hard); break; }
      case 'kerb': cue('knock', { gain: 0.35, rate: 1.1 }); hands.shake(0.2, 0.1); break; case 'grass': cue(e.ground === 'gravel' ? 'stone' : 'knock', { gain: 0.6 }); hands.shake(0.45, 0.2); break; case 'spin': eyes.hit(0.35); hands.shake(0.5, 0.25); break;
      case 'back': cutNext = true; dust.lift(); break; case 'finish': cue('last', { gain: 0.8 }); break; default:
    }
  }

  function draw({ view, state, events, dt, real, phase }) {
    if (!view || !state) return; const c = state.cars[0]; hands.poll(phase); hands.foot = hands.pressing(); if (phase !== lastPhase) { if (phase === 'start' || phase === 'attract' || (phase === 'countdown' && freshRun)) { cut(); post = -1; } if (phase === 'done') cut(); lastPhase = phase; waited = phase === 'start' ? 0 : waited; }
    waited += real; if (phase === 'countdown') begun += real; if (state.done) ended += phase === 'done' ? real : dt; else ended = 0; c.over = state.done;
    const many = state.mode === 'race' ? 6 : 1; for (let k = 0; k < many; k++) take(view, k, at[k]); others = at.slice(1, many); const me = at[0];
    for (const e of events) happened(e, state, phase); if (cutNext) { cut(); cutNext = false; }
    layCar(me, c, dt, phase); look(phase, me, c, dt, real);
    const eyeTo = camera.position.distanceTo(V.set(me.x, me.y, me.z)) - 0.4; // (behind the result all stand still: one that stopped between the eye and the visitor's car would fill the picture, so it is left out)
    const run = others.map((p, k) => { const o = state.cars[k + 1]; return Object.assign(p, { stop: o.brake > 0.06 ? 1 : 0, hidden: phase === 'done' && (p.hidden || camera.position.distanceTo(V.set(p.x, p.y, p.z)) < eyeTo) }); });
    paintRoad(world, RUSH.drive, eyes.name === 'chase' || eyes.name === 'seat' ? c.speed : 0, { calm: calm() }); posts.pack(camera); world.update({ x: me.x, z: me.z, heading: me.heading, height: me.y, contacts }, camera, real, run.filter((p) => !p.hidden)); light.update(camera, { sun: world.sun, way: world.air.way, behind: phase === 'running' || phase === 'countdown' || phase === 'paused', key: world.air.key }); field.update(run, camera, dt, world.sun, car.detail === 'fine' ? 0 : 9, eyes.name === 'chase');
    // ---- the ghost, only while it is there; not in the frame in which it comes or begins again
    if (state.mode === 'time') { const g = core.ghostAt(state), new_ = events.some((e) => e.type === 'lap'); if (g && ghostWas.on && !new_) { take(view, 1, at[6]); at[6].turned.fill(g.s / 0.23); field.setGhost(at[6], Math.hypot(at[6].x - me.x, at[6].z - me.z), dt); } else field.setGhost(null); ghostWas.on = !!g; ghostWas.s = g?.s; } else { field.setGhost(null); ghostWas.on = false; }
    const met = boards.update(dt, phase === 'start' ? [] : [Object.assign(me, { speed: c.speed }), ...run.map((p, k) => Object.assign(p, { speed: state.cars[k + 1].speed }))], camera.position); if (met && phase === 'running') { ctx.audio.cue('rub', { gain: 0.5 + 0.5 * met, rate: 1.35 }); eyes.hit(0.15 + 0.25 * met); hands.shake(0.3, 0.1); }
    if (dt > 0 && phase !== 'start') { if (posts.touch(Object.assign(me, { speed: c.speed }), SIZE) && phase === 'running') { ctx.audio.cue('cone', { gain: 0.45, rate: 1.3 }); hands.shake(0.2, 0.08); } for (const p of run) posts.touch(p, SIZE); posts.update(dt); }
    leaveTraces(0, me, c, dt); floor(me, c, dt, phase === 'running'); if (many > 1) others.forEach((p, k) => { if (Math.abs(track.lead(way, c, state.cars[k + 1])) < 70) leaveTraces(k + 1, p, state.cars[k + 1], dt, 0.5); });
    const chase = phase === 'running' && !state.done, show = chase && guided && eyeName === 'chase' || (chase && guided); dust.line(core.guide(state).map((g) => ({ x: g.y, y: g.z, z: g.x, heading: g.heading, pitch: g.pitch, roll: g.roll, tone: g.tone, key: Math.round((g.x * 7 + g.y * 13) * 10), far: Math.hypot(g.y - me.x, g.x - me.z) })), show, dt);
    camera.getWorldDirection(V); dust.update(dt, { much: calm() || !chase ? 0 : 0.34 * clamp((c.speed - 22) / 8) + 0.26 * clamp((c.tow - 0.2) / 0.6), way: V, speed: Math.max(0, c.speed) });
    if (phase === 'running' || phase === 'attract' || phase === 'countdown') { tell(state, me, c, phase); teach(state, c, dt, phase); } hear(state, c, dt, phase); screens.tick(real); sweep.pace(real); if (open && phase === 'done') fillBoard();
  }

  // ---------------------------------------------------------------- the frame's words
  const options = (mode) => ({ mode, ...(mode === 'time' ? { ghost } : {}) });
  function pausedFacts() { const state = ctx.runner.state, run = state.runs[0], race = state.mode === 'race', s = track.wrap(way, state.cars[0].s); return { s, rivals: race ? state.cars.slice(1).map((o, k) => ({ s: o.s, color: TEAMS[k].color })) : [], facts: race ? [[nth(state.place), 'place'], [`${Math.max(1, run.lap)}/${core.LAPS}`, 'lap'], [globalThis.raceClock(state.time, 1), 'time']] : [[`${Math.max(1, run.lap)}/${core.LAPS}`, 'lap'], [run.best === null ? '-' : globalThis.raceClock(run.best, 3), 'best lap']] }; }
  // the board: everybody's time. Who is still on the track when the visitor comes home drives on behind the result, and the row fills in when that car crosses the line.
  let open = null;
  function board(r) { const state = ctx.runner.state, first = Math.min(...state.runs.map((one) => one.finish ?? Infinity)), names = r.finished ? state.order.map((k) => (k ? TEAMS[k - 1].name : 'YOU')) : r.order, all = names.map((name) => { const k = name === 'YOU' ? 0 : TEAMS.findIndex((one) => one.name === name) + 1; return { name, f: state.runs[k].finish }; }); all.sort((a, b) => (a.f ?? Infinity) - (b.f ?? Infinity) || 0); return all.map(({ name, f }) => { return { name, value: f === null ? (name === 'YOU' && r.ended === 'idle' ? 'on the grid' : 'on track') : f === first ? globalThis.raceClock(f, 1) : `+${(f - first).toFixed(1)}` }; }); }
  function fillBoard() {
    const { runs, order } = ctx.runner.state, key = `${order}|${runs.map((one) => one.finish)}`; if (key === open.key) return; open.key = key; const { r } = open, rows = board(r), second = rows[1];
    screens.board(rows, r.place === 1 && second.value === 'on track' ? null : outcome(r.place === 1 ? { ...r, rival: second.name } : r), calm()); if (runs.every((one) => one.finish !== null)) open = null;
  }
  function screen(name, what) {
    if (name === 'countdown' && what.lamp === 3) { freshRun = ctx.runner.state.tick === 0; begun = 0; if (freshRun) ctx.audio.cue('contactor', { gain: 0.8 }); what = { ...what, fresh: freshRun }; hands.forget(); }
    if (name === 'paused') what = { ...what, ...pausedFacts() }; if (name === 'done' && what.result.mode === 'race') { what = { ...what, result: { ...what.result, rows: board(what.result) } }; open = what.result.finished ? { r: what.result, key: '' } : null; } else open = null; if (name === 'done' && what.result.ghost) { ghost = what.result.ghost; keep(); }
    screens.screen(name, what); if (name === 'start') loading.gone();
  }
  function outcome(r) {
    if (r.mode === 'time') { if (!r.finished) return 'No lap was finished.'; if (r.first === null) return 'That lap is your ghost now.'; return Math.abs(r.first - r.best) < 0.005 ? 'Level with your best.' : r.beat ? `Your best by ${(r.first - r.best).toFixed(2)} s.` : `${(r.best - r.first).toFixed(2)} s behind your best.`; }
    if (!r.finished) return r.ended === 'idle' ? `You never left the grid. Hold ${touch ? 'GO' : '↑'} to drive.` : 'The race closes 110 s after the winner.'; const runs = ctx.runner.state.runs, him = runs[TEAMS.findIndex((one) => one.name === r.rival) + 1]?.finish, gap = him === null || him === undefined || runs[0].finish === null ? r.gap : Math.abs(him - runs[0].finish), g = `${gap.toFixed(1)} s`; /* (the rules guess the gap at the line; by now the other one is home too, and the board shows it) */ return r.place === 1 ? (him === null || him === undefined ? `${r.rival} is about ${Math.max(1, Math.round(gap))} s behind.` : `${r.rival} was ${g} behind.`) : `${r.rival} won by ${g}.`.replace(/^(.*)$/, (all) => (r.order[0] === r.rival ? all : `${r.rival} was ${g} ahead.`));
  }
  // for the tests and films: window.__exp.play.context.parts
  ctx.parts = { world, boards, posts, sweep, car, field, dust, eyes, screens, hands, light, POSTS, set eye(name) { eyeName = name; }, get eye() { return eyeName; }, set line(on) { guided = on; }, get line() { return guided; } };
  // the music's second layer: speed opens it, a rival within a car's length or two and the last lap open it further, a slow corner closes it
  const beside = (s) => s.cars.some((o, k) => k && s.runs[k].finish === null && Math.abs(o.s - s.cars[0].s) < 8), music = { heat: (s) => Math.min(1, Math.max(0, 1.5 * s.cars[0].speed / TOP - 0.35) + (beside(s) ? 0.2 : 0) + (s.runs[0].lap >= s.laps ? 0.25 : 0)) };
  const shared = { core, view: core.view, angles: core.ANGLES, linger: 2.5, runOn: true, music };
  return {
    film: FILM,
    modes: [{ value: 'race', label: 'Race', ...shared, options: () => options('race') }, { value: 'time', label: 'Time attack', ...shared, options: () => options('time') }],
    update: (dt) => hands.frame(performance.now(), dt), input: () => hands.read(), draw, screen, render({ renderer: r, scene: all }) { r.render(all, camera); const c = ctx.runner?.state?.cars?.[0]; if (c && eyes.quick) { const me = at[0]; sweep.draw(camera, Object.assign(me, { speed: c.speed }), { quick: eyes.quick }); } }, outcome, demo: { skill: 0.92, words: 'Autopilot driving' }, press: (phase) => phase !== 'paused' && screens.go(phase === 'done' ? 'again' : 'start'),
    again() { posts.root.visible = true; for (const k in rock) rock[k] = 0; moved = false; idle = pushes = aimed = mouseFor = 0; dust.reset(); boards.reset(); posts.reset(); car.reset(); heat = 0; ended = sunny = 0; cutNext = true; freshRun = true; owed.fill(0); chips.next = 0; ghostWas.on = false; hands.forget(); },
    enter() { loading.set(1); }, leave() { screens.dispose(); hands.dispose(); }, dispose: leave,
  };
}
