// HOLD THE LINE, the play: three laps against three rivals; the visitor slides P, I and D while the car steers itself. This file ties the rules (line-core.js) to the
// picture (line-track, line-table, line-model, line-marks, line-view), the three faders and the sounds (line-sound). How it is meant: tools/studio-play-20270119/line.md.
import * as THREE from 'three';
import * as core from './line-core.js';
import { CAR } from './line-car.js';
import { COURSES, LEFT, ORDER, RIGHT, bounds, laneAt, placeAt, road } from './line-course.js';
import { LIVERY, buildCars, loadCars } from './line-model.js';
import { buildTrack } from './line-track.js';
import { FIELD, buildTable, placeOf } from './line-table.js';
import { loadHall } from './light-hall.js';
import { loadPicture } from './light-surface.js';
import { createLightRoom, surface } from './light-room.js';
import { buildMarks } from './line-marks.js';
import { buildView } from './line-view.js';
import { makeSounds } from './line-sound.js';

const { START } = core, KEYS = ['p', 'i', 'd'], ORDINAL = ['', '1st', '2nd', '3rd', '4th'], clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const WORDS = { p: ['Steady', 'Weaving'], i: ['Hold', 'Wound up'], d: ['Calm', 'Shaky'] }, FAST = 'Fast'; // what each fader is for when it is up, and what it does when there is too much of it; down is fast
const PAINT = { p: ['var(--red)', 'var(--white)'], i: ['var(--yellow)', 'var(--ink)'], d: ['var(--cyan)', 'var(--ink)'] }; // as the caps on the machine
const BAND = 0.09, CLICK = 0.4; // so far to both sides of the best place reaches the marked window on a fader; s that a held key rests there before it goes on, so that a fader is as easy to stop as a real one with a notch
const OFF = 0.11, NEAR = BAND; // a fader further than OFF from where it would be better gets the amber arrow, until it stands in the window (which is green then)
const NOTES = { loop: 'One of everything', ribbon: 'Long corners', switchback: 'Tight and busy' };
const TILES = Object.fromEntries(Object.entries({ loop: 'tile-loop.f86d08eb9f3b5789', ribbon: 'tile-ribbon.7c3a29cfe288782b', switchback: 'tile-switchback.d556e4cfd67a7376' }).map(([key, name]) => [key, new URL(`../../assets/play/20270119/line/${name}.webp`, import.meta.url).href])); // taken by line-tiles.cjs
const CSS = LIVERY.map(({ color }) => `rgb(${color.map((x) => Math.round(255 * Math.pow(Math.min(1, x * 1.05), 1 / 2.2)))})`); // the four cars' colours, for the screens, the map and the table of the result
const DRAWN = 20, APART = 0.15; // the map is drawn as if the course were so many times as large, with a point every so many metres
const MARKS = { tighten: 0.45, loosen: 0.14 }; // s: the amber marks move so long before the road does; somebody who follows them a quarter to half a second late is in time
const SOON = [{ tighten: 1.3, loosen: MARKS.loosen }, { tighten: MARKS.tighten, loosen: 0.5 }]; // no arrow where the road changes so soon that it would turn round at once
const SUN = [-3.7, 5.2, 3.5], EXPOSURE = 1.10, POOLS = '0.70 + 0.40 * (0.5 + 0.5 * sin(p.x * 1.05 + 0.6)) * (0.5 + 0.5 * sin(p.z * 1.22 - 0.4 + 0.5 * p.x)) + 0.12 * sin(p.x * 0.43 - p.z * 0.37)'; // the lamp over the table, the film, pools of light between which it is a little darker
const PACE = 2.3, PER = 7, REST = 4 * PER; // numbers a car takes in view(); after them the visitor's s, off, speed, turn

const BESIDE = (middle) => ({ position: new THREE.Vector3(middle[0], 8.8, -middle[1] + 19.2), target: new THREE.Vector3(middle[0], 0.3, -middle[1] + 1.3), open: 0.40 }); // on a computer the name stands beside the machine, not over it

export async function playLine(ctx) {
  const { hud, stage, audio, renderer } = ctx, { scene, camera } = stage, own = (one) => ctx.own(one);
  ctx.progress(0.1); const fonts = document.fonts ? document.fonts.load('800 100px "Inter Tight"').catch(() => {}) : null;
  const [levels, hall, scuffs] = await Promise.all([loadCars({ signal: ctx.signal }).then((one) => { ctx.progress(0.55); return one; }), loadHall(ctx, 'line', { half: true }), loadPicture(new URL(`../../assets/play/20270129/surfaces/track-scuffs${ctx.lowTier ? '-half' : ''}.webp`, import.meta.url).href, { signal: ctx.signal, own, repeat: true, sharp: 4, colorSpace: THREE.NoColorSpace }), fonts]); ctx.progress(0.75);
  for (const one of Object.values(levels)) own(one);
  const mirror = hall.mirror({ turn: -38, much: 1.1, calm: 0.6, lamps: [{ at: [-1.5, 6, -3.4], size: [5.5, 1.5], light: 8 }, { at: [1.8, 6, 2.6], size: [5.5, 1.5], light: 8 }] }), behind = hall.backdrop({ ...placeOf([0, 0]), exposure: EXPOSURE, blur: 1.0, light: 0.66, low: 0.7, last: true }), light = stage.light({ environment: mirror, environmentIntensity: 0.46, key: 3.1, fill: 0.0, hemisphere: 0.0, from: SUN, radius: 1.7, shadowSize: ctx.lowTier ? 1024 : 2048 });
  const cars = buildCars(levels, { own }), marks = buildMarks({ own, lowTier: ctx.lowTier }), sounds = makeSounds(audio); scene.add(behind.mesh, cars.root, marks.root);
  stage.centered = true; light.key.color.setRGB(1.0, 0.965, 0.905); const grained = surface(renderer, own, 512, 4); let room = null;

  // ---- one course at a time; another game of the machine is another course on the same table ----
  let map = null, lit = null, since = 0, standing = false;
  let course = null, way, track, table, view, middle, drawn, kept = [];
  const keep = (one) => { kept.push(one); return one; };
  // the light of the table: once for each course (play/20270204/light-room.js)
  function relight() {
    track.root.updateMatrixWorld(true); table.root.updateMatrixWorld(true); const c = light.key.color, i = light.key.intensity, [x, y] = middle, half = [FIELD[0] / 2 + 0.3, FIELD[1] / 2 + 0.3], still = [...track.still, ...table.still];
    room = createLightRoom({ renderer, own: keep, box: [new THREE.Vector3(x - half[0], 0.002, -y - half[1]), new THREE.Vector3(x + half[0], 0.72, -y + half[1])], sun: { way: new THREE.Vector3(...SUN), color: [c.r * i, c.g * i, c.b * i] }, environment: scene.environment, strength: scene.environmentIntensity, things: still, again: room, pool: POOLS, soft: ctx.lowTier ? 0 : 2.4, ...(ctx.lowTier ? { cell: 0.14, tall: 0.09, sharp: 2048, rays: 32, layers: 4, wide: 512 } : { cell: 0.07, tall: 0.055, sharp: 4096, rays: 96, layers: 6, wide: 1024 }) });
    for (const { mesh } of still) mesh.castShadow = false; const dressed = new Set(); for (const root of [track.root, table.root, cars.root]) root.traverse((o) => { const m = o.material; if (m?.isMeshStandardMaterial && !dressed.has(m) && !worn.has(m)) { dressed.add(m); if (root === cars.root) worn.add(m); room.wear(m, m.userData.light ?? { mirrored: 'near' }); } });
  }
  const worn = new Set();
  function lay(key) {
    if (course === key) return; for (const one of kept) one.dispose?.(); if (track) scene.remove(track.root, table.root); kept = []; course = key; way = road(key); const box = bounds(way); middle = [(box.min[0] + box.max[0]) / 2, (box.min[1] + box.max[1]) / 2];
    track = buildTrack(way, { own: keep, renderer, mirror, surface: grained, scuffs }); behind.stand(placeOf(middle)); table = buildTable({ own: keep, middle, mirror, surface: grained }); scene.add(track.root, table.root); relight(); view = buildView({ way, camera, reduced: ctx.reducedMotion }); standing = false; shape(); view.cut(0); map = null; lit = null; wasPhase = ''; // (a course just chosen is shown whole first)
    drawn = Array.from({ length: Math.round(way.length / APART) }, (unused, k) => { const at = placeAt(way, k * way.length / Math.round(way.length / APART), 0); return [at.x * DRAWN, -at.y * DRAWN]; }); hud.parts.map.set(drawn, { step: DRAWN * way.length / drawn.length, scale: 1.1 });
  }
  const others = (state, at = (k) => state.cars[k].s) => [3, 2, 1].map((k) => ({ s: at(k) * DRAWN, color: CSS[k] }));
  own({ dispose() { for (const one of kept) one.dispose?.(); kept = []; } });

  // ---- the three faders ----
  let called = false, typed = false, alone = 0, faulty = { p: 0, i: 0, d: 0 }, advised = { p: 0, i: 0, d: 0 }; const marked = { p: null, i: null, d: null }, notch = { p: null, i: null, d: null }, was = { ...START };
  const LESS = { p: 'KeyA', i: 'KeyS', d: 'KeyD' }, MORE = { p: 'KeyQ', i: 'KeyW', d: 'KeyE' }, faders = Object.fromEntries([['p', 'P', 'left', 'Q A'], ['i', 'I', 'center', 'W S'], ['d', 'D', 'right', 'E D']].map(([key, label, slot, hint]) => [key, hud.slider({ label, name: key, slot, min: 0, max: 1, step: 0.01, value: START[key], vertical: true, color: PAINT[key][0], on: PAINT[key][1], ends: [key === 'p' ? FAST : '', ''], format: () => WORDS[key][0], keys: { less: [LESS[key]], more: [MORE[key]] }, hint, sweep: 0.45 })]));
  hud.keys([[['Q', 'A'], WORDS.p[0]], [['W', 'S'], WORDS.i[0]], [['E', 'D'], WORDS.d[0]]]);
  ctx.input.on('key', (code) => { if (['KeyQ', 'KeyA', 'KeyW', 'KeyS', 'KeyE', 'KeyD'].includes(code)) typed = true; });

  // ---- the still picture ----
  // the machine as one stands before it in the hall: the console with its three faders below, the table behind it
  const whole = (wide, beside) => { if (beside) return BESIDE(middle); const narrow = clamp((2.6 - wide) / 1.2), low = clamp((wide - 3.7) / 1.1), spot = (y, z) => new THREE.Vector3(middle[0], y, -middle[1] + z); return { position: spot(6.8 + 1.9 * narrow, 15.2 - 0.3 * narrow), target: spot(-0.6, 2.2 - 0.1 * narrow - 0.7 * low), open: Math.max(0.27 - 0.055 * low, 0.48 / wide) }; };
  function shape() {
    const seen_ = hud.free(), tall = ctx.phase === 'done' && (ctx.width < ctx.height * 0.9 || ctx.width < 640) && ctx.height >= 500, gap = ctx.height - 529, size = Math.max(150, gap), free = tall ? { ...seen_, y: 176 + (gap - size) / 2, height: size } : seen_ /* (on a phone's result the car stands between the plate, which ends at 176, and the words above the four, 353 from below) */, wide = free.width / free.height, g = placeAt(way, way.length + core.GRID, laneAt(1)), at = (along, left, up) => new THREE.Vector3(g.x + Math.cos(g.heading) * along - Math.sin(g.heading) * left, g.z + up, -(g.y + Math.sin(g.heading) * along + Math.cos(g.heading) * left));
    view.resize(ctx.width, ctx.height, free, free.y + free.height / 2 - seen_.y - seen_.height / 2); if (ctx.phase === 'start' || ctx.phase === 'loading' || !standing) { standing = true; const down = Math.min(1, Math.max(0, (wide - 2) / 1.4)), lane = wide > 5 ? 0.95 : 1;
      const beside = free.x > 100 && ctx.width > 900;
      view.still(beside ? { position: at(-1.95, -2.05, 1.25), target: at(0.30, -0.02, -0.08), open: 0.235 } : { position: at(-1.85 + 0.2 * down * lane, -1.71 - 0.21 * (1 - down), 1.15), target: at(0.55 + 0.6 * down, -0.12 + 0.42 * down, -0.08 - 0.07 * down), open: wide > 5 ? 0.15 : clamp(0.5 / wide, 0.16, 0.205) },
        whole(wide, beside)); }
  }

  // ---- the screens of the machine: the course, the four as dots, who is where ----
  // (before the start only the course, in the middle: the title and the buttons stand before the list)
  function screen(state, numbers, names) {
    const c = table.canvas.getContext('2d'), { width: W, height: H } = table.canvas; if (!map) { const box = bounds(way), k = Math.min(600 / (box.max[0] - box.min[0]), 336 / (box.max[1] - box.min[1])), ox = 34 + (600 - k * (box.max[0] - box.min[0])) / 2, oy = (H - k * (box.max[1] - box.min[1])) / 2; map = { at: (x, y) => [ox + (x - box.min[0]) * k, H - oy - (y - box.min[1]) * k], line: new Path2D(), k }; for (let i = 0; i <= way.n; i += 5) { const [x, y] = map.at(way.x[i], way.y[i]); if (i) map.line.lineTo(x, y); else map.line.moveTo(x, y); } map.line.closePath(); }
    c.fillStyle = '#0a3da6'; c.fillRect(0, 0, W, H); c.save(); if (!names) c.translate((W - 668) / 2, 0); c.lineJoin = 'round'; c.strokeStyle = '#dfe5ee'; c.lineWidth = 1.05 * map.k; c.globalAlpha = 0.92; c.stroke(map.line); c.globalAlpha = 1; c.strokeStyle = '#0b0f16'; c.lineWidth = 3; c.stroke(map.line);
    const css = (k) => CSS[k];
    for (const k of [3, 2, 1, 0]) { const [x, y] = map.at(numbers[k * PER], -numbers[k * PER + 2]); c.fillStyle = '#05070b'; c.beginPath(); c.arc(x, y, k ? 14 : 19, 0, 7); c.fill(); c.fillStyle = css(k); c.beginPath(); c.arc(x, y, k ? 10.5 : 15, 0, 7); c.fill(); }
    c.restore(); if (names) { c.textBaseline = 'middle'; [...state.cars.keys()].sort((a, b) => state.cars[a].place - state.cars[b].place).forEach((k, i) => { const y = 62 + 87 * i; if (!k) { c.fillStyle = '#072a78'; c.beginPath(); c.roundRect(660, y - 38, 344, 76, 12); c.fill(); } c.fillStyle = css(k); c.beginPath(); c.roundRect(676, y - 26, 52, 52, 9); c.fill(); c.fillStyle = LIVERY[k].ink > 0.5 ? '#fff' : '#0a0a0a'; c.font = '800 40px "Inter Tight", Arial, sans-serif'; c.textAlign = 'center'; c.fillText(String(k + 1), 702, y + 3); c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '700 46px "Inter Tight", Arial, sans-serif'; c.fillText(state.cars[k].name, 748, y + 3); }); }
    table.screen.needsUpdate = true;
  }

  // ---- one picture ----
  // left alone, the camera flies higher behind the car, and comes down where the road goes through the gate and under the bridge
  let height = 0; const above = (on, s, dt) => { const low = [0, way.bridge.over].some((x) => { const d = ((s - x) % way.length + 1.5 * way.length) % way.length - way.length / 2; return d > -2.6 && d < 1.3; }); height += ((on && !low ? 1 : 0) - height) * (1 - Math.exp(-dt / 0.45)); if (!on) height = 0; return height; };
  let toward = 0, counted = 0, wished = null, planned = false, flashed = -9, coached = '', praised = -1, told = { loose: 0, tight: 0 }, seed = 5, ended = 0, wasPhase = '', sound = ''; const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }, spot = new THREE.Vector3(), seen = new THREE.Vector3();
  const say = (text, kind, seconds = 0.8, least = 0.5) => { if (ctx.phase !== 'running' || ctx.time - flashed < least) return; flashed = ctx.time; hud.flash(text, { kind, seconds }); };
  const face = (k, side, state) => { const car = state.cars[k], along = side > 0 || Math.abs(car.angle) > 0.12 ? CAR.nose * 0.96 : CAR.plug[0], at = placeAt(way, car.s + along, laneAt(car.lane) + (side > 0 ? LEFT - 0.0015 : -RIGHT + 0.0015)); return { at: spot.set(at.x, at.z + 0.02, -at.y), heading: at.heading }; };

  // place, lap, and how far the car is that counts: the one in front, or for the first the one behind (at an even pace, in seconds)
  function show(state) { const me = state.cars[0], lap = Math.min(state.laps, me.lap + 1), near = state.cars.find((car, k) => k && car.place === (me.place > 1 ? me.place - 1 : 2)), gap = (Math.abs(near?.gap ?? 0) / PACE).toFixed(1); return { place: me.place, of: 4, plate: ['Lap', `${lap}/${state.laps}`], glass: state.time < 1 ? '' : gap === '0.0' ? 'Side by side' : me.place > 1 ? [`${gap} s`, `to ${ORDINAL[me.place - 1]}`] : [`${gap} s`, 'ahead'], share: clamp(me.s / (state.laps * way.length)), parts: state.laps, label: `${ORDINAL[me.place]} of 4, lap ${lap} of ${state.laps}, ${gap} seconds ${me.place > 1 ? 'behind' : 'ahead'}` }; }
  // the four as they come in. Who is still on the road when the result stands drives on by the same rules, on a copy
  function home(state) { const copy = JSON.parse(JSON.stringify(state)); for (let n = 0; n < 30 / core.STEP && copy.cars.some((car) => car.finish === null); n++) core.step(copy, {}); return copy.cars.map((car, k) => ({ name: car.name, me: !k, color: CSS[k], finish: car.finish ?? Infinity })).sort((a, b) => a.finish - b.finish); }
  const clock = (t) => (Number.isFinite(t) ? `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}` : 'Out'), title = (name) => name[0] + name.slice(1).toLowerCase();

  return {
    core, runOn: true, linger: 1.7, demo: { skill: 0.9 }, options: (mode) => ({ course: mode || ORDER[0] }),
    modes: ORDER.map((value) => ({ value, label: COURSES[value].title, note: NOTES[value], picture: TILES[value] })),
    angles: [0, 1, 2, 3].map((k) => k * PER + 3),
    view(state) { const list = []; for (let k = 0; k < 4; k++) { const p = core.pose(state, k), { spun } = state.cars[k]; list.push(p.x, p.z, -p.y, p.heading, p.pitch, spun[0], spun[1]); } const me = state.cars[0]; list.push(me.s, me.off, me.speed, me.turn); return list; },
    mode(value) { lay(value || ORDER[0]); },
    enter() { if (!course) lay(ORDER[0]); },
    again() { if (!course) lay(ORDER[0]); for (const key of KEYS) faders[key].set(START[key], true); faulty = { p: 0, i: 0, d: 0 }; alone = 0; coached = ''; praised = -1; told = { loose: 0, tight: 0 }; flashed = -9; ended = 0; marks.clear(); for (const key of KEYS) { faders[key].word(''); faders[key].advise(0); notch[key] = null; was[key] = START[key]; } view.won(false); track.tell(true); track.start(0); view.cut(ctx.phase === 'attract' ? 1 : 0); sounds.quiet(); },
    film: EXPOSURE, resize() { if (view) shape(); },
    input() { called = true; return { p: faders.p.value, i: faders.i.value, d: faders.d.value }; },

    draw({ view: n, state, events, dt, time, phase }) {
      if (!course || state.course !== course) return; const me = state.cars[0];
      for (let k = 0; k < 4; k++) { const p = cars.poses[k], o = k * PER, car = state.cars[k]; p.x = n[o]; p.y = n[o + 1]; p.z = n[o + 2]; p.heading = n[o + 3]; p.left = n[o + 5]; p.right = n[o + 6]; p.lean = (p.lean ?? 0) + (clamp(car.turn * car.speed / 6, -1, 1) - (p.lean ?? 0)) * (1 - Math.exp(-dt / 0.05)); p.nod = (p.nod ?? 0) * Math.exp(-dt / 0.06); if (car.jolt > 0.3) p.nod = 0.014 * Math.min(1, car.speed / 2); p.pitch = n[o + 4] + p.nod; p.roll = 0.022 * p.lean; }
      cars.commit(); marks.tick(dt); marks.under(cars.poses);
      // ---- what happened ----
      for (const one of events) {
        const k = one.car ?? 0;
        if (one.type === 'hit') { const { at, heading } = face(k, one.side, state), speed = state.cars[k].speed + 1; marks.sparks(at, heading, one.side, speed, Math.round(12 + 26 * one.strength), random); marks.dust(at, heading, one.side, speed, 6, random); marks.chips(at, heading, one.side, speed, Math.round(4 + 10 * one.strength), random); marks.scuff(at, heading, one.side, 0.05 + 0.07 * one.strength, 0.5 + 0.5 * one.strength); if (!k) { view.knock(0.35 + 0.65 * one.strength); track.hit(one.side, 0.55 + 0.45 * one.strength); } }
        if (one.type === 'joint') view.knock(0.10 * Math.min(1, one.speed / 2.5));
      }
      if (dt > 0) for (let k = 0; k < 4; k++) { const car = state.cars[k], slide = clamp((car.slide - 0.18) * 1.1) * clamp(car.speed), hard = car.wall && car.speed > 0.5 ? 0.3 : 0; for (const side of [0, 1]) marks.tyre(k, side, cars.poses[k], Math.max(slide, hard)); if (car.wall && car.speed > 0.6 && random() < dt * 34) { const { at, heading } = face(k, car.wall, state); marks.sparks(at, heading, car.wall, car.speed, 2, random); if (random() < 0.4) { marks.dust(at, heading, car.wall, car.speed, 1, random); marks.scuff(at, heading, car.wall, 0.05, 0.4); } } }

      // ---- the camera ----
      if (phase !== wasPhase) { if (phase === 'countdown') hud.display.set(show(state)); /* (the frame asks for it only once the race runs) */ if (phase === 'attract') view.cut(1); if (phase === 'start' && (wasPhase === '' || wasPhase === 'attract' || wasPhase === 'loading')) { view.cut(0); view.arrive(4.5, 1.8); } wasPhase = phase; }
      toward = phase === 'start' || phase === 'loading' || phase === 'done' && ctx.reducedMotion ? 0 : 1; if ((me.finish !== null || phase === 'done') && ended === 0) { ended = time || 1e-6; view.won(true); track.tell(false); }
      const s = n[REST], off = n[REST + 1], speed = n[REST + 2]; view.update({ dt, car: { s, off, speed, turn: n[REST + 3] }, toward, over: 1.9, time, high: above(phase === 'attract' && !ctx.reducedMotion, s, dt) });
      if (toward === 0 && view.blend < 0.02) { const p = placeAt(way, core.GRID + 0.9, laneAt(1)); light.follow(seen.set(p.x, 0, -p.y), 2.4); } else { const p = placeAt(way, s + 0.55, laneAt(1)); light.follow(seen.set(p.x, p.z, -p.y), 1.7); }
      if (me.wall && phase === 'running') track.hit(me.wall, 0.45); track.update(s, speed, time, dt);

      // ---- lamps, faders, screens ----
      counted = phase === 'countdown' ? counted + dt : 0; const red = phase === 'countdown' ? Math.min(3, 1 + Math.floor(counted / 0.7)) : 0, go = phase === 'running' && state.time < 1.6, now = `${red}${go}`; if (now !== lit) { lit = now; track.start(red, go); }
// (nobody has asked the faders for a while: a bot drives, and they go along with it)
      alone = called ? 0 : dt > 0 && (phase === 'running' || phase === 'attract') ? alone + 1 : alone; called = false; if (alone > 3) for (const key of KEYS) if (Math.abs(faders[key].value - me.knobs[key]) > 0.012) faders[key].set(me.knobs[key], true);
      table.faders(alone > 3 ? me.knobs : { p: faders.p.value, i: faders.i.value, d: faders.d.value });
      const racing = phase === 'running' && me.finish === null, wish = racing || phase === 'countdown' ? core.advice(me, way, core.SETS, MARKS) : null, soon = wish && SOON.map((lead) => core.advice(me, way, core.SETS, lead)), wrong = { p: +(me.weave > 0.5), i: +(me.wound > 0.6), d: +(me.twitch > 0.62) };
      if (wish !== wished) { wished = wish; for (const one of KEYS) advised[one] = 0; } // (another piece of road: judged anew)
      KEYS.forEach((one, i) => { mark(one, wish ? wish[i] : null, dt); if (racing) stopAt(one, wish[i], dt); else was[one] = faders[one].value; });
      KEYS.forEach((one, i) => { const far = (to) => to[i] - faders[one].value, off = wish && soon.every((one) => far(wish) * far(one) > 0) ? far(wish) : 0, size = Math.abs(off); advised[one] = size > OFF ? Math.sign(off) : size < NEAR || Math.sign(off) !== advised[one] ? 0 : advised[one]; faders[one].advise(advised[one]); const bad = racing && wrong[one]; if (bad !== faulty[one]) { faulty[one] = bad; faders[one].word(bad ? WORDS[one][1] : '', bad ? 'bad' : ''); } });
      hud.parts.map.at(s * DRAWN, placeAt(way, s).heading + Math.PI / 2, others(state, (k) => state.cars[k].s));
      if (phase !== 'paused') planned = false; else if (!planned) { planned = true; hud.parts.plan(drawn, s * DRAWN, others(state), { step: DRAWN * way.length / drawn.length }); }
      if ((since -= dt || 0.016) <= 0 && table.seen.now) { since = ctx.lowTier ? 0.25 : 0.12; table.seen.now = false; screen(state, n, !(['start', 'loading'].includes(phase) || phase === 'countdown' && hud.look.layout === 'tall')); }
      if (phase === 'running') { sounds.set(state); coach(state); } else if (sound !== phase) sounds.quiet(); sound = phase;
    },

    display: show,
    facts(state) { const me = state.cars[0]; return [[ORDINAL[me.place], 'Place'], [`${Math.min(state.laps, me.lap + 1)}/${state.laps}`, 'Lap'], me.best ? [clock(me.best), 'Best lap'] : [`${me.knocks}`, me.knocks === 1 ? 'Knock' : 'Knocks']]; },
    music: { heat: (s) => Math.min(1, s.cars[0].quiet / 1.5) * (0.6 * Math.max(0, 1 - Math.min(...s.cars.slice(1).map((c) => Math.abs(c.gap))) / 1.4) + 0.4 * (s.cars[0].lap >= s.laps - 1)) }, // (a car close by and the last lap open it, a knock shuts it for 1.5 s)
    react(event) {
      const { type } = event, { state } = ctx.runner, me = state.cars[0], near = event.car ? Math.exp(-Math.abs(ctx.runner.state.cars[event.car].gap) / 1.2) * 0.3 : 1;
      if (type === 'hit' && !event.car && me.knobs.p < 0.42 && state.leg.tight) say('Too loose!', 'miss', 0.8, 0.3);
      if (type === 'hit') return { sound: 'knock', gain: near * (0.35 + 0.65 * event.strength), rate: 1.15 - 0.35 * event.strength };
      if (event.car) return null;
      if (type === 'joint') return { sound: 'joint', gain: clamp(event.speed / 2.6, 0.2, 1.1), rate: 0.9 + 0.1 * event.speed };
      if (type === 'straight' && event.quick) return { sound: 'good', gain: 0.8, rate: 1 + 0.12 * event.free };
      if (type === 'bends') { if (event.row) say(event.row > 1 ? `Clean, ${event.row} in a row` : 'Clean!', 'good', 0.8, 0.4); return event.row ? { sound: 'good', rate: 1 + 0.06 * event.row } : null; }
      if (type === 'close') { say('Close!', 'good', 0.6, 2.5); return { sound: 'air', gain: 1 }; }
      if (type === 'lost') return 'relay';
      if (type === 'lap' && event.lap < core.LAPS) return { sound: 'lap' };
      if (type === 'lastLap') { say('Last lap', undefined, 1.1, 0); return { sound: 'last' }; }
      if (type === 'place') return event.up ? { sound: 'good', gain: 0.8, rate: 1.26 } : { sound: 'miss', gain: 0.45 };
      return null;
    },
    outcome(result) {
      const { place, finished, knocks, best } = result, facts = [...(finished ? [[clock(best), 'Best lap']] : []), [`${knocks}`, knocks === 1 ? 'Knock' : 'Knocks']]; if (!finished) return { text: 'Three laps in time, then it counts.', head: 'TIME UP', facts };
      const cars = home(ctx.runner.state), second = cars[1].finish - cars[0].finish;
      const text = place === 1 ? (second < 0.3 ? 'First, by a nose.' : 'First across the line.') : place === 2 ? `${title(cars[0].name)} was ${second.toFixed(1)} s quicker.` : knocks > 5 ? 'Tighten sooner, before the corner.' : 'Pull P down on the straights.';
      return { text, head: ORDINAL[place], rows: cars.map((car, k) => ({ place: k + 1, name: car.me ? 'You' : title(car.name), value: clock(car.finish), color: car.color, me: car.me })), facts };
    },
    leave() { sounds.quiet(); },
  };

  // The window on a fader: where it is best now. It glides to its next place.
  function mark(one, to, dt) { let at = marked[one]; at = to === null || at === null || ctx.reducedMotion || Math.abs(to - at) < 0.005 ? to : at + (to - at) * (1 - Math.exp(-dt / 0.06)); if (at === marked[one]) return; marked[one] = at; faders[one].band(at === null ? null : [clamp(at - BAND), clamp(at + BAND)]); }
  // A held key brings a fader to the best place and rests there for a moment, then goes on. (Fingers and the mouse see where to let go.)
  function stopAt(one, to, dt) {
    const fader = faders[one], n = notch[one], held = ctx.input.axis([LESS[one]], [MORE[one]]);
    if (!held || n && n.at !== to) notch[one] = null; else if (n) { if ((n.left -= dt) > 0) fader.set(n.at, true); } else if ((was[one] - to) * held < 0 && (fader.value - to) * held >= 0) { notch[one] = { at: to, left: CLICK }; fader.set(to, true); }
    was[one] = fader.value;
  }
  // In the first lap (once GO has gone) a word a moment before the faders want to change, if they stand wrong: first in so many words which way, then shorter. Later only for somebody who has just knocked.
  function coach(state) {
    const { cue, cars: [me] } = state;
    if (me.lap === 0 && !state.row && me.speed > 2.22 && me.knobs.p < 0.66 && !state.next[0].bend && state.next[0].long > 2 && cue.want === 'loose' && cue.in > 0.9 && praised !== state.next[0].index && me.finish === null) { praised = state.next[0].index; say('Fast!', 'good', 0.7, 0); return; }
    if (state.time < 0.9 || me.finish !== null || !(me.lap === 0 || me.quiet < 4)) return; const early = me.lap === 0 && me.s < 3 && cue.want === 'loose', to = early ? 'loose' : cue.want === 'loose' ? 'tight' : 'loose', next = early ? 'start' : `${me.lap} ${cue.index}`; if (coached === next || !early && cue.in > 0.75) return;
    const then = early ? 0 : cue.in + 0.1, [place] = core.advice(me, way, core.SETS, { tighten: then, loosen: then }), up = to === 'tight' ? 1 : -1; // (the word never says another thing than the arrows, nor sends a fader past its place)
    if ((place - me.knobs.p) * up > OFF && advised.p * up >= 0) { coached = next; if (early) { say('Match the marks', undefined, 1.7, 0.2); return; } const words = told[to]++ < 2 && me.lap === 0, one = !typed && !matchMedia('(pointer: coarse)').matches; say(to === 'tight' ? words ? one ? 'P up' : 'P and D up' : 'Tighten!' : words ? one ? 'P down' : 'P and D down' : 'Loosen!', undefined, words ? 1.1 : 0.8, 0.2); }
  }
 }
