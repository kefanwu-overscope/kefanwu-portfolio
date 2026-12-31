// KEEP YOUR COOL (jacket): the scene. A motorbike ride from the desert into a blizzard and on to a volcano; the rider wears the cooling jacket, and one switches it before the next climate begins.
// The rules are in ride-core.js and know nothing of this file; the rider is ride-rider.js. What stands where: tools/studio-play-20270119/jacket.md
//   jacket-shade.js  light, air, surfaces of the three climates    jacket-land.js  the ground        jacket-sky.js  sky and far land     jacket-things.js  stones, plants, batteries, ramps
//   jacket-air.js    the wall of the next climate, flakes, spray   jacket-eyes.js  the cameras       jacket-lens.js  haze, ice, glow       jacket-sound.js   what one hears
//   jacket-hands.js  keys, mouse, thumbs, gamepad                  jacket-screens.js  everything that speaks to the race interface
// A game: speeds, distances, climates, the gauge and the hot side are made for play. None of them is a result of the project, and the real jacket was never tested on a motorbike.
import * as THREE from 'three';
import * as core from './ride-core.js';
import { climateAt, placeAt, road } from './ride-course.js';
import { createRider, loadRider } from './ride-rider.js';
import { bakeGround } from './race-ground.js';
import { CLIMATE, NAMES, bakeSurfaces, createAir } from './jacket-shade.js';
import { createSky, loadSkies } from './jacket-sky.js';
import { createLand } from './jacket-land.js';
import { createThings } from './jacket-things.js';
import { createEmber, createFlakes, createSpray, createWall } from './jacket-air.js';
import { createEyes } from './jacket-eyes.js';
import { createLens } from './jacket-lens.js';
import { film as setFilm } from './light-film.js';
import { compileUntil } from './stage.js';
import { createHands } from './jacket-hands.js';
import { createSound } from './jacket-sound.js';
import { createScreens } from './jacket-screens.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, toward = (from, to, dt, quick) => from + (to - from) * (1 - Math.exp(-dt * quick));
const AHEAD = { desert: [0.62, 0.44, 0.22], blizzard: [0.16, 0.22, 0.29], volcano: [0.98, 0.47, 0.115] }, GLOW = { desert: [1.10, 0.77, 0.42], blizzard: [0.62, 0.67, 0.72], volcano: [1.10, 0.40, 0.095] }, FILMS = { desert: [0.8, 0.04, 0.05], blizzard: [0.95, 0, 0.05], volcano: [1, 0, 0.15] }, PULL = { desert: 1, blizzard: 0.62, volcano: 0.72 }, FILM = { white: 1, contrast: 0.05, warm: 0.04, colour: 0.8 }, PLANTS = new URL('../../assets/play/20270123/jacket/plants.webp', import.meta.url).href;
// What the picture needs of a state, blended between two steps of the rules by the frame. Axes of three.js: x to the left, y up, z along
const view = (state) => { const p = core.pose(state), at = placeAt(road(state.seed), state.s, 0); return [p.y, p.z, p.x, p.heading, at.heading, p.lean, p.pitch, state.s, state.across, state.speed, state.height, state.steer]; };
const picture = async (url, signal) => { const a = await fetch(url, { signal }); if (!a.ok) throw new Error(`${url}: ${a.status}`); return createImageBitmap(await a.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', imageOrientation: 'flipY' }); };

const isSmall = ({ lowTier }) => lowTier || matchMedia('(pointer: coarse)').matches;
// The road's shader is long: the graphics driver works on it for two seconds and more. It begins with the first request, or when somebody stands at the machine (frame.js), on a piece of road without pictures
// under the same lamps; the real road then finds it ready.
export function early({ renderer, lowTier, signal }) {
  const simple = isSmall({ lowTier }), scene = new THREE.Scene(), land = createLand({ air: createAir(), maps: {}, simple, ahead: 0 }), sun = new THREE.DirectionalLight(), target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }), before = renderer.getRenderTarget(); sun.castShadow = true;
  scene.add(land.root, sun, new THREE.DirectionalLight(), new THREE.DirectionalLight()); renderer.setRenderTarget(target); const built = compileUntil(renderer, signal, scene, new THREE.PerspectiveCamera()).catch(() => {}); renderer.setRenderTarget(before);
  return { simple, built, dispose() { land.dispose(); target.dispose(); sun.dispose(); } };
}

export async function create(ctx) {
  const { camera } = ctx.stage, scene = new THREE.Scene(), { // (a scene of its own: the frame would build every shader of ctx.stage.scene a second time, for a picture without the lens)
     renderer, signal, lowTier: simple } = ctx, touch = matchMedia('(pointer: coarse)').matches, calm = () => ctx.reducedMotion, small = isSmall(ctx); if (ctx.early?.simple !== small) ctx.own(early(ctx));

  // ---------------------------------------------------------------- making it, in steps, behind a picture
  const screens = await createScreens({ root: ctx.hud.root, surface: ctx.hud.surface, act: ctx.act, tune: ctx.music, best: () => ctx.best.get(), reduced: calm, sound: () => ctx.audio.on, touch: () => touch, lever: (v, how) => (hands ? hands.lever(v, how) : 0), signal }), made = [], own = (o) => { made.push(o); return o; };
  const leave = () => { screens.dispose(); scene.environment = null; sun.shadow.map?.depthTexture?.dispose(); sun.dispose(); for (const o of made.splice(0).reverse()) o.dispose?.(); };
  const breathe = async (share) => { screens.loading(share); await new Promise((yes) => { let done = false; const go = () => { if (!done) { done = true; yes(); } }; requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 60); }); if (signal.aborted) throw new DOMException('left', 'AbortError'); };
  const film = { ...FILM }, air = createAir(), sun = new THREE.DirectionalLight(0xffffff, 1), fill = new THREE.DirectionalLight(0xffffff, 0.4), rim = new THREE.DirectionalLight(0x000000, 1); let sky, land, things, wall, flakes, spray, ember, rider, lens, eyes, envs, sound, hands;
  try {
    let there = 0; const one = async (promise) => { const got = await promise; screens.loading(0.03 + 0.37 * ++there / 4); return got; };
    const [skies, files, plants] = await Promise.all([one(loadSkies({ signal, simple: small })), one(loadRider({ level: small ? 'middle' : 'near', signal })), one(picture(PLANTS, signal)), one(document.fonts?.load('800 40px Race').catch(() => {}) ?? null)]); await breathe(0.42);
    const surfaces = own(await bakeSurfaces(renderer, { size: small ? 512 : 1024, breathe: () => breathe(0.46) })); await breathe(0.52); const tar = own(bakeGround(renderer, small ? 1024 : 2048)); await breathe(0.58);
    sky = own(createSky({ air, skies: skies.skies })); envs = sky.lights(renderer); for (const t of Object.values(envs)) own(t); await breathe(0.64);
    land = own(createLand({ air, maps: surfaces, stones: tar.stones, wear: tar.wear, simple: small, ahead: 8 })); things = own(createThings({ air, maps: surfaces, plants, simple: small })); await breathe(0.70);
    wall = own(createWall({ air, picture: skies.wall })); flakes = own(createFlakes({ air, count: small ? 2000 : 5200 })); spray = own(createSpray({ air })); ember = own(createEmber()); rider = own(createRider({ files, level: small ? 'middle' : 'near', simple: small })); if (!small) rider.setLevel('middle'); await breathe(0.76);
    lens = own(createLens({ simple: small })); eyes = createEyes(camera, { ground: () => -99, calm });
    scene.add(sky.mesh, land.root, things.root, wall.root, flakes.mesh, spray.mesh, ember.mesh, rider.root, sun, sun.target, fill, fill.target, rim, rim.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.012; scene.environment = envs.desert; rider.root.rotation.order = 'YXZ';
    camera.near = 0.12; camera.far = 1600;
    // the first road, laid; then all shaders of it, while the loading picture still moves
    land.use(road(4)); things.use(road(4), land); land.update(0, 99); things.update(0); wall.set({ x: 0, y: 0, z: 200, heading: 0 }, 'blizzard', 1); await breathe(0.84);
    const was = [renderer.shadowMap.enabled, renderer.shadowMap.type, renderer.toneMapping, renderer.toneMappingExposure]; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; setFilm(renderer, film); const built = lens.compile(renderer, scene, camera); [renderer.shadowMap.enabled, renderer.shadowMap.type, renderer.toneMapping, renderer.toneMappingExposure] = was; await Promise.race([built.catch(() => {}), new Promise((yes) => setTimeout(yes, 9000))]); await breathe(0.98);
  } catch (error) { leave(); throw error; }

  // ---------------------------------------------------------------- the interface, the hands, the sounds
  sound = createSound(ctx.audio); hands = own(createHands({ input: ctx.input, act(name) { if (name === 'start') screens.go(ctx.phase === 'done' ? 'again' : 'start'); else ctx.act[name]?.(); } }));

  // ---------------------------------------------------------------- one picture
  const me = { x: 0, y: 0, z: 0, heading: 0, road: 0, lean: 0, pitch: 0, rise: 0, s: 0, across: 0, speed: 0, over: 0, steer: 0 }, feel = { haze: 0, frost: 0, snow: 0, glow: 0, white: 0, tip: 0, dip: 0, expose: 1, pull: 1, gust: 0, more: 0, near: 1, rush: 0, env: '', skid: 0 }, rimWay = new THREE.Vector3(0, 0.4, 1), V = new THREE.Vector3(), F = new THREE.Vector3(), R = new THREE.Vector3(), ride = new THREE.Vector3(), contacts = [new THREE.Vector3(), new THREE.Vector3()], owed = { cloud: 0, bits: 0 };
  let way = null, seed = null, gone = new Set(), distance = 0, was = 0, push = 0, waited = 0, begun = 0, lastPhase = '', shot = 0, shotFor = 0, fell = 0, fresh = true, time = 0, slide = 0, slideSide = 1, endSide = 1;
  const turned = () => calm() || waited > 1.0; // after the end: the camera no longer looks down the road
  function use(state) { way = road(state.seed); seed = state.seed; gone = new Set(); land.use(way); things.use(way, land); land.update(state.s, 99); screens.course(way); things.gate(state.best > 50 ? state.best : null); things.update(state.s); spray.clear(); fresh = true; feel.snow = 0; distance = 0; }
  const frontAt = (leg) => { const p = placeAt(way, leg.from, 0); return { x: p.y, y: p.z, z: p.x, heading: p.heading }; };

  // ---- the climate of this place: light, air, wall, flakes
  function weather(state, dt) {
    const c = climateAt(way, me.s, state.leg), leg = way.legs[c.index], next = way.legs[Math.min(way.legs.length - 1, c.index + 1)], far = next.index === leg.index ? 999 : next.from - me.s, still = calm();
    // the border itself, by the way to it: the storm closes round the rider over the last 24 m, the old sky goes while nobody can see it, and the new air opens over the next 24 m
    const coming = far < 40, gate = coming ? next : leg, from = coming ? leg.name : way.legs[Math.max(0, c.index - 1)].name, to = gate.name, past = gate.index ? me.s - gate.from : 999, m = smooth(-12, 5, past), front = coming || past < 16 ? gate : next, much = front === gate ? 1 - smooth(4, 16, past) : clamp((296 - far) / 64);
    feel.white = still ? 0 : 0.96 * smooth(-24, -4, past) * (1 - smooth(5, 26, past));
    let ahead = null; if (much > 0 && front.index) { const at = frontAt(front), left = front === gate ? 1 - m : 1; V.set(at.x - camera.position.x, 0, at.z - camera.position.z).normalize(); ahead = { color: GLOW[front.name], much: much * (front.name === 'blizzard' ? 0.45 : 0.85) * left, way: V, light: AHEAD[front.name].map((v) => v * left), far: Math.max(0, front.from - me.s), dark: left * (front.name === 'volcano' ? 0.80 : front.name === 'blizzard' ? 0.25 : 0.30) }; wall.set(at, front.name, much * (front.name === 'desert' ? 0.45 : front.name === 'volcano' ? 0.92 : 1)); } else wall.set(null, '', 0);
    feel.more = toward(feel.more, c.more, dt, 5); air.set({ from, to, m, more: feel.more, strength: gate.strength, ahead, white: feel.white, time }); sky.set(from, to); const { u } = air; u.uGust.value = clamp(mix(from === 'blizzard' ? 0.85 : 0.40, to === 'blizzard' ? 0.85 : to === 'desert' ? 0.34 : 0.50, m) * (1 + 0.8 * feel.more), 0, 1.3); land.uniforms.uHeat.value = leg.name === 'desert' ? Math.max(0, feel.more) : 0; feel.expose = air.now.expose; feel.pull = mix(PULL[from], PULL[to], m); things.still(1 - 0.8 * mix(+(from !== 'desert'), +(to !== 'desert'), m)); film.colour = mix(FILMS[from][0], FILMS[to][0], m); film.warm = mix(FILMS[from][1], FILMS[to][1], m); film.contrast = mix(FILMS[from][2], FILMS[to][2], m);
    // flakes: this climate's, and from 150 m on the first of the next one
    const soon = clamp((150 - far) / 150), changing = coming || past < 26, a = changing ? from : leg.name, b = changing ? to : next.name, share = changing ? (coming ? mix(0.5 * soon, 1, m) : m) : 0.5 * soon, load = (name) => (name === leg.name ? leg.strength * (1 + 0.8 * feel.more) : 0.8) * (name === 'blizzard' ? 0.95 : name === 'volcano' ? 0.75 : 1); eyes.speed(dt, ride); if (dt <= 0 || ride.length() > 90) ride.set(Math.sin(me.road) * me.speed, 0, Math.cos(me.road) * me.speed);
    flakes.update({ camera, from: a, to: b, share, much: [load(a), changing ? mix(soon * 0.7, load(b), m) : soon * 0.7], winds: [CLIMATE[a].wind, CLIMATE[b].wind], ride, height: ctx.height * renderer.getPixelRatio(), clear: still ? 0.55 : 0.9 }, still ? dt * 0.5 : dt); flakes.mesh.material.uniforms.uTime.value = time;
    const env = m > 0.5 ? to : from; if (env !== feel.env) { feel.env = env; scene.environment = envs[env]; } scene.environmentIntensity = env === 'volcano' ? 1.7 : env === 'blizzard' ? 1.25 : 1.4; const L = u.uSunLight.value; sun.color.setRGB(L.r, L.g, L.b); sun.intensity = Math.PI * (env === 'volcano' ? 3.0 : 1); const hot = (from === 'volcano' ? 1 - m : 0) + (to === 'volcano' ? m : 0), near = ahead ? Math.exp(-ahead.far / 90) : 0, glow = ahead?.light ?? [0, 0, 0]; rim.color.setRGB(...[4.4, 1.5, 0.42].map((v, k) => v * hot + 2.4 * glow[k] * near)); F.copy(CLIMATE.volcano.sun).multiplyScalar(hot + 0.001); if (ahead) F.addScaledVector(V, near); rimWay.copy(F.normalize()).add(R.set(-0.62, 0.85, 0)).normalize(); /* (from the mountain, but aside and above: straight against him it would reach nothing one sees) */ return { c, leg, next, far, much, was: from };
  }

  // ---- the bike and its rider
  function lay(state, dt, phase) {
    const turn = phase !== 'start' ? 0 : calm() ? 1 : Math.sin(waited * 1.05 + 0.5), show = Math.sign(turn) * smooth(0.12, 0.62, Math.abs(turn)), j = show ? { ...state.jacket, lever: -show, air: show > 0 ? -0.55 * show : -0.42 * show } : state.jacket, /* (at the start the jacket shows what it does: cold, then warm) */ standing = phase === 'start' || (phase === 'countdown' && state.tick === 0), speed = standing ? 0 : me.speed; if (dt > 0) push = toward(push, clamp((speed - was) / dt, -14, 14), dt, 6); was = speed; distance += speed * dt; const row = land.rowAt(me.s, {});
    feel.dip = state.flying ? 0 : row.rift * 0.55; feel.tight = row.tight; const tip = state.flying ? clamp(state.climb / Math.max(12, state.speed), -0.14, 0.14) * 0.9 : state.height > 0.02 ? 0.10 : feel.dip && row.rift < 1 ? (me.s - Math.floor(me.s) > 2 ? 0 : -0.05) : 0; feel.tip = toward(feel.tip, tip, dt, 9); const cold = clamp(-j.body, 0, 1), blizzard = way.legs[state.leg].name === 'blizzard'; feel.snow = toward(feel.snow, blizzard ? 0.55 : 0, dt, blizzard ? 0.22 : 0.9); feel.glow = toward(feel.glow, clamp(j.hot), dt, 4);
    const rough = state.rough || state.scraping ? 1 : 0, t = distance, bump = [rough * 0.018 * (Math.sin(t * 2.7) + 0.6 * Math.sin(t * 6.1)), rough * 0.018 * (Math.sin((t - 1.46) * 2.7) + 0.6 * Math.sin((t - 1.46) * 6.1))]; if (state.flying) bump[0] = bump[1] = -0.05;
    slide = state.down ? Math.min(1, slide + dt * 4) : 0; const lean = state.down ? slideSide * mix(me.lean, 1.32, smooth(0, 1, slide)) : me.lean;
    rider.update({ x: me.x, z: me.z, height: me.y - feel.dip + (state.down ? 0.06 * slide : 0), heading: me.heading + (state.down ? slideSide * 0.75 * smooth(0, 1, slide) : 0), lean: lean, steer: standing ? 0.12 * Math.sin(waited * 0.6) : clamp(-me.steer * 0.10 / (1 + speed / 14) - me.lean * 0.02, -0.4, 0.4), speed, distance, ax: standing ? 0 : push, bump, stop: push < -3 ? 1 : 0, lamp: 1, frost: Math.max(clamp(core.frost(state) * 1.3), 0.30 * clamp(-j.lever)), glow: Math.max(0, feel.glow) * (state.overheated ? 1 : 0.9), strip: clamp(j.lever * 1.4, -1, 1), air: clamp(j.air / (j.air < 0 ? 0.55 : 0.42), -1, 1), snow: feel.snow, fans: standing ? 0.35 : clamp(0.25 + Math.abs(j.lever) * 0.75), shiver: clamp((cold - 0.45) * 2) }, dt);
    if (state.down) rider.root.rotation.z = 0; rider.root.rotation.x = -(me.pitch + feel.tip); rider.root.updateMatrixWorld(true); rider.contacts(contacts); rider.place('hot', V); F.copy(camera.position).sub(V); ember.set(V.addScaledVector(R.set(-Math.cos(me.heading), 0, Math.sin(me.heading)), 0.05), F.x * Math.sin(me.heading) + F.z * Math.cos(me.heading) > 0 ? 0 : clamp((feel.glow - 0.45) / 0.55) * (0.55 + 0.45 * (state.overheated ? 1 : 0)), time, F.copy(V).sub(contacts[0]).add(R.copy(V).sub(contacts[1]))); land.uniforms.uBike.value.set(me.x, me.z, 0, clamp(1 - me.over * 0.8)); // (the shadow right under it)
    sun.target.position.set(me.x, me.y + 0.7, me.z); sun.position.copy(sun.target.position).addScaledVector(air.u.uSun.value, 14); rim.target.position.copy(sun.target.position); rim.position.copy(sun.target.position).addScaledVector(rimWay, 14);
  }
  function traces(state, where, dt) {
    if (dt <= 0 || state.flying || me.speed < 5) return; const name = where.c.change < 0.5 && where.c.index ? way.legs[where.c.index - 1].name : where.leg.name, v = clamp(me.speed / 40), rough = state.rough || state.scraping, color = name === 'desert' ? [0.86, 0.60, 0.36] : name === 'blizzard' ? [0.98, 1.04, 1.12] : [0.16, 0.115, 0.10]; F.set(Math.sin(me.road), 0, Math.cos(me.road)); R.set(-F.z, 0, F.x); const back = contacts[1];
    owed.cloud += dt * v * (rough ? 46 : name === 'blizzard' ? 36 : 30) * (state.down ? 1.6 : 1); while (owed.cloud > 1) { owed.cloud -= 1; const a = (Math.random() - 0.5), side = a * (rough ? 2.2 : 1.2); spray.cloud(back.x + R.x * a * 0.2 - F.x * 0.45, back.y + 0.12, back.z + R.z * a * 0.2 - F.z * 0.45, F.x * me.speed * 0.42 + R.x * side, 0.5 + (rough ? 1.4 : 0.7) * Math.random(), F.z * me.speed * 0.42 + R.z * side, { size: 0.12 + 0.10 * Math.random(), grow: rough ? 1.9 : 1.6, seconds: rough ? 0.95 : 0.7, alpha: rough ? 0.42 : name === 'blizzard' ? 0.17 : 0.075, color }); }
    if (rough || state.down) { owed.bits += dt * 34 * v; while (owed.bits > 1) { owed.bits -= 1; const a = Math.random() - 0.5, spark = (state.down || state.scraping) && name !== 'blizzard' && Math.random() < 0.6; spray.bit(back.x, back.y + 0.05, back.z, F.x * me.speed * 0.55 + R.x * a * 5, 1.5 + 3 * Math.random(), F.z * me.speed * 0.55 + R.z * a * 5, { size: spark ? 0.010 : 0.022, seconds: 0.7, color: spark ? [6, 2.6, 0.6] : color.map((x) => x * 0.8), floor: back.y }); } }
  }

  // ---- where one looks from
  function look(state, dt, real, phase) {
    const layout = screens.layout, tall = layout === 'tall', low = layout === 'low', slim = !tall && !low && ctx.width < 1.5 * ctx.height, below = tall ? screens.below : 0, short = tall ? clamp((below - 0.37) / 0.05) : 0, brief = tall && ctx.height < 720, tiny = tall && ctx.height < 600, far = 1 + 0.26 * short + (tiny ? 0.54 : 0), UP = [slim ? -0.03 : 0, tall ? 0.988 - below - (0.40 / far + 0.345) : 0]; let shift = null; // (upright: the picture is moved up, so that the tyres stand on the road over the thumbs' place)
    if (phase === 'start') { const a = calm() ? 138 : 138 + 8 * Math.sin(waited * 0.22); /* (from behind his right shoulder: the bag with the module, both hoses, and the road he is about to take) */ eyes.round(me, a, tall ? { out: tiny ? 9.0 : brief ? 6.7 : 5.6, high: 1.35, on: 0.86, fov: 46, name: 'start' } : low ? { out: 5.3, high: 1.15, on: 0.82, fov: 34, name: 'start' } : { out: slim ? 6.2 : 4.9, high: 1.25, on: 0.80, fov: 38, name: 'start' }, real); shift = tall ? [0, tiny ? 0.125 : brief ? 0.105 : 0.075] : low ? [0.19, -0.10] : slim ? [0.24, -0.08] : [0.20, -0.10]; }
    else if (phase === 'countdown' && state.tick === 0) { if (!calm() && begun < 1.0 && !short) { eyes.round(me, 142, tall ? { out: 6.9, high: 1.6, on: 0.88, fov: 50, name: 'module' } : low ? { out: 5.0, high: 1.5, on: 1.20, fov: 38, name: 'module' } : { out: slim ? 5.0 : 4.0, high: 1.5, on: 1.18, fov: 38, name: 'module' }, real); } else eyes.chase(me, real, { layout, banks: state.banks, across: me.across, far, flight: 1.3 }); if (tall || slim) shift = eyes.name === 'module' ? [0, -0.005] : UP; }
    else if (phase === 'attract') { shotFor -= real; if (shotFor <= 0 || shot < 0) { shot = (shot + 1) % 3; shotFor = [9, 5, 6][shot]; eyes.cut(); } if (shot === 1) eyes.round(me, 40, { out: tall ? (tiny ? 8.6 : brief ? 6.6 : 5.4) : slim ? 5.9 : low ? 5.2 : 4.9, high: 0.8, on: 0.9, fov: tall ? 50 : 40, name: 'front', along: 0.3 }, dt); else if (shot === 2) eyes.round(me, tall ? 154 : 140, { out: tall ? (tiny ? 8.8 : brief ? 6.8 : 5.6) : slim ? 5.6 : low ? 5.0 : 4.6, high: 1.35, on: 0.9, fov: tall ? 54 : 46, name: 'low', along: tall ? -0.1 : 0.45 }, dt); else eyes.chase(me, dt, { layout, banks: state.banks, across: me.across, far, push, boost: state.boost ? 1 : 0, rough: state.rough ? 1 : 0 }); shift = tall ? [0, tiny ? 0.12 : brief ? 0.10 : 0.06] : low ? [0.20, -0.09] : slim ? [0.26, -0.08] : [0.22, -0.09]; }
    else if (phase === 'done') { const [right, left] = state.banks ?? [-7, 7], room = Math.max(3.1, (endSide > 0 ? me.across - right : left - me.across) - 0.7); eyes.round(me, endSide * (122 + (calm() ? 0 : 9 * Math.sin(waited * 0.2))), tall ? { out: tiny ? 9.4 : brief ? 7.6 : 6.3, high: 1.25, on: 0.9, fov: 50, name: 'end', flight: 1.7, room } : { out: slim ? 6.0 : 4.9, high: 1.2, on: 0.84, fov: 38, name: 'end', flight: 1.7, room }, real); shift = tall ? [0, tiny ? -0.06 : brief ? -0.035 : -0.075] : low ? [0.21, -0.05] : slim ? [0.285, -0.04] : [0.285, -0.045]; }
    else { eyes.chase(me, dt, { layout, banks: state.banks, across: me.across, far, push, boost: state.boost ? 1 : 0, rough: state.rough || state.scraping ? 1 : 0, spread: state.boost && !calm() ? 4 : 0 }); if (tall || slim) shift = UP; }
    // the rider stays in the middle, clear of lever, dial and thumbs, however hard he leans: what is too much is taken back by moving the picture
    if (eyes.name === 'chase') {
      camera.clearViewOffset(); camera.updateMatrixWorld(true); const x = (p) => p.project(camera).x * 0.5, most = tall ? 0.085 : 0.075; const head = x(rider.place('chest', V)), foot = x(F.copy(contacts[1])), y = 0.5 - F.y * 0.5, mid = 0.6 * head + 0.4 * foot, [, up] = shift || [0, 0];
      shift = [most * Math.tanh(mid / most) - mid, Math.min(up, (tall ? 1 - below - 0.016 : 0.978) - y)]; if (phase === 'attract') { const [aside, high] = tall ? [0, 0.80] : [low ? 0.19 : slim ? 0.24 : 0.20, 0.90]; shift = [shift[0] + aside, high - y]; }
      if (phase === 'countdown' && !calm() && !short) { const w = smooth(1.0, 1.95, begun); shift = [shift[0] * w, mix(tall || slim ? -0.005 : 0, shift[1], w)]; } // out of the first view without a jump
    }
    const w = ctx.width, h = ctx.height; if (shift) camera.setViewOffset(w, h, -shift[0] * w, -shift[1] * h, w, h); else if (camera.view) camera.clearViewOffset(); things.pixel(2 * Math.tan(camera.fov * Math.PI / 360) / h);
    camera.getWorldDirection(V); fill.target.position.set(me.x, me.y + 0.9, me.z); fill.position.copy(fill.target.position).addScaledVector(V, -9); fill.position.y += 4; const s = air.u.uSkyLight.value; fill.color.setRGB(s.r, s.g, s.b); fill.intensity = feel.env === 'volcano' ? 2.3 : feel.env === 'blizzard' ? 3.4 : 4.2; feel.near = fresh || calm() ? +['start', 'module', 'end'].includes(eyes.name) : toward(feel.near, +['start', 'module', 'end'].includes(eyes.name), real, 3); fill.intensity *= mix(1, feel.env === 'desert' ? 2.3 : 1.7, feel.near); if (feel.env === 'volcano') { fill.color.setRGB(0.44, 0.49, 0.55); fill.intensity *= 1 + 1.1 * (feel.tight || 0); } /* (between the walls only their glow reaches his back) */ const close = !small && (['start', 'module'].includes(eyes.name) || (eyes.name === 'end' && turned())); if (!small) rider.setLevel(close ? 'near' : 'middle'); things.few(close); land.few(close); flakes.few(close);
  }

  function happened(e, state, phase) {
    const loud = phase === 'running'; if (loud) { screens.event(e, state); sound.event(e, state); }
    if (e.type === 'fall') { fell = 1; slide = 0; slideSide = e.side > 0 ? 1 : -1; eyes.hit(1); } else if (e.type === 'up') { if (!calm()) lens.feel.w = 0; eyes.cut(); } else if (e.type === 'land') eyes.hit(clamp(e.speed / 9)); else if (e.type === 'scrape') eyes.hit(0.4); else if (e.type === 'scorch') eyes.hit(0.6);
  }

  function draw({ view: now, state, events, dt, real, phase }) {
    if (!now || !state) return; if (phase !== lastPhase) { if (phase === 'start') { waited = 0; eyes.cut(); } if (phase === 'attract') { shot = -1; shotFor = 0; } if (phase === 'countdown') begun = 0; if (phase === 'done') waited = 0; lastPhase = phase; } waited += real; if (phase === 'countdown') begun += real; time += phase === 'paused' ? 0 : calm() ? real * 0.7 : real;
    if (state.seed !== seed || (state.s < 1 && me.s > 40)) use(state); [me.x, me.y, me.z, me.heading, me.road, me.lean, me.pitch, me.s, me.across, me.speed, me.over, me.steer] = now; me.rise = Math.tan(me.pitch); hands.poll(phase);
    for (const e of events) happened(e, state, phase); for (const i of state.taken) if (!gone.has(i)) { gone.add(i); if (way.things[i]?.kind === 'battery') { things.take(i); if (phase === 'running') screens.battery(); } }
    if (phase === 'done') { const long = state.speed ** 2 / 18, p = placeAt(way, Math.min(way.length - 20, state.s + long), state.across); if (eyes.name !== 'end') endSide = me.across > 0 ? 1 : -1; /* the side with more room */ things.rest({ x: p.y, z: p.x, F: [Math.sin(p.heading), Math.cos(p.heading)], side: endSide, long, turned: turned() }); } else things.rest(null);
    land.update(me.s, 1); things.update(me.s); const where = weather(state, dt || real); lay(state, dt, phase); traces(state, where, dt); spray.update(dt); look(state, dt, real, phase);
    const h = core.haze(state), f = core.frost(state), live = phase === 'running' || phase === 'attract' || phase === 'paused'; feel.haze = toward(feel.haze, live ? h : 0, real, h > feel.haze ? 3 : 5); feel.frost = toward(feel.frost, live ? f : 0, real, f > feel.frost ? 2.2 : 5);
    const desert = where.leg.name === 'desert' && where.c.change > 0.5; feel.rush = live ? clamp(eyes.rush - 0.35) * 0.8 + (state.boost ? 0.35 : 0) : toward(feel.rush, 0, real, 6); /* (he rolls to a stop with a sharp picture) */ lens.feel.set(feel.haze, feel.frost, calm() ? 0 : feel.rush * feel.pull, 0); lens.more.x = feel.expose; lens.more.z = calm() ? 0 : clamp(feel.haze * 0.9 + (desert ? 0.10 + 0.25 * Math.max(0, feel.more) : 0)); lens.uniforms.uTime.value = time; lens.uniforms.uCentre.value.set(0.5, layoutCentre());
    if (phase !== 'start') screens.ride({ state, me, where, way, hands, phase }); sound.set({ state, me, where, phase, dt: real, push }); screens.tick(real); fresh = false;
  }
  const layoutCentre = () => (screens.layout === 'tall' ? 0.47 : 0.45);

  function screen(name, what) { if (name === 'countdown' && what.lamp === 3) hands.forget(); if (name === 'running') hands.live(true); else hands.live(false); screens.screen(name, what, ctx.runner?.state); }
  const outcome = () => '';
  ctx.parts = { renderer, air, sky, land, things, wall, flakes, spray, rider, lens, eyes, screens, hands, me, feel, sun, fill, rim }; // for the tests and films: window.__exp.play.context.parts
  const music = { mood: (s) => road(s.seed).legs[s.leg].name, heat: (s) => Math.min(1, 0.1 + 1.6 * Math.abs(s.jacket.body) + 0.25 * s.last) }; // (each climate its own colour; the further from comfortable, the more)
  return { core, view, music, film, angles: [3, 4], linger: 1.8, runOn: true, options: () => ({ best: ctx.best.get() ?? null }), input: () => hands.read(ctx.runner?.state), draw, screen, outcome, render: (what) => lens.render({ ...what, scene }), demo: { skill: 0.85, words: 'Autopilot riding' }, press: (phase) => ['start', 'attract', 'done'].includes(phase) && screens.go(phase === 'done' ? 'again' : 'start'),
    again() { spray.clear(); eyes.cut(); hands.forget(); feel.haze = feel.frost = feel.snow = feel.glow = 0; push = was = 0; distance = 0; gone = new Set(); seed = null; }, enter() { screens.loading(1); }, leave() { screens.dispose(); hands.dispose(); }, dispose: leave };
}
