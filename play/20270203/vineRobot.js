// GROWTH SPURT: the vine robot's rescue run, on the hall's long green table. The rules are vine-core.js; here is what one sees, hears and holds.
// tools/studio-play-20270119/vine.md says what is what.
import * as core from './vine-core.js';
import { createBody } from './vine-body.js';
import { createDuct } from './vine-duct.js';
import { ASSETS, FILM, createHall } from './vine-hall.js';
import { createSound, voicesOf } from './vine-sound.js';
import { createScreen, createStand } from './vine-stand.js';
import { createToy } from './vine-toy.js';
import { clamp, dice, mix, paintMaterial, smooth } from './vine-kit.js';

const RAD = Math.PI / 180, POSTER = 2.85, PULL = 40, PIECES = 18; // how far the body lies out on the start picture; px one pulls back to reel; nine pieces in and nine out
const HIT = { press: 'Press', fan: 'Fan', steam: 'Steam', door: 'Door', shutter: 'Shutter', fold: 'Sagged' }; // what it was that cost the seconds
const CLOSE = { press: 'Close one', fan: 'Between the blades', steam: 'Just in time', door: 'Under the wire', floor: 'Off in time', gap: 'Just over', roof: 'Right behind you', shutter: 'Last gap!' };

export async function create(ctx) {
  const { THREE, hud, stage, renderer, input, audio } = ctx, { scene, camera } = stage, low = ctx.lowTier;
  stage.centered = true; ctx.progress(0.1);
  const hall = await createHall(ctx), light = stage.light({ environment: hall.mirror, environmentIntensity: 0.9, key: 1.7, fill: 0.2, hemisphere: 0.12, from: [2.2, 6, 1.6], radius: 3.4 }); scene.background = new THREE.Color(0x2b2f36); camera.near = 0.05; camera.far = 90;
  const stand = await createStand(ctx.models); ctx.progress(0.6);
  const duct = createDuct({ low }), body = createBody({ low }), toy = createToy(), sparks = createSparks(THREE), sound = createSound(audio), screen = createScreen(); for (const one of [toy.group, toy.plinth]) one.scale.setScalar(core.SIZE.toy / 0.3); toy.plinth.position.set(1, 0.054, 0.62); toy.group.name = 'vine-toy'; toy.plinth.name = 'vine-lift'; screen.group.scale.setScalar(0.68); screen.group.position.set(-0.12, 2.5, 0.05); screen.group.rotation.set(-0.02, 0.4, 0);
  scene.add(hall.group, duct.group, stand.group, body.group, toy.group, toy.plinth, screen.group, sparks.mesh); for (const one of [duct, body, hall, toy, screen]) ctx.own(one); ctx.progress(0.9);

  /* ---------- controls ---------- */
  const grow = hud.button({ label: 'Grow', name: 'grow', slot: 'right', main: true, hold: true, silent: true, keys: ['Space', 'ArrowUp', 'KeyW'], hint: 'Space' }), reel = hud.button({ label: 'Reel', name: 'reel', slot: 'right', second: true, hold: true, silent: true, keys: ['ArrowDown', 'KeyS', 'ShiftLeft'], hint: 'Down' });
  const gauge = hud.gauge({ label: 'Air', slot: 'center', min: 0, max: 1, value: core.REST, band: [0.36, 0.78] }), lamps = hud.lamps({ label: 'Way' });
  let finger = null, pulled = false; // or anywhere on the picture: hold to grow, pull back to reel
  input.on('down', (p) => { if (finger || p.button > 0) return; p.claim('play'); finger = p; pulled = false; });
  input.on('move', (p) => { if (p === finger) pulled = p.y - p.startY > (pulled ? PULL * 0.5 : PULL); });
  input.on('up', (p) => { if (p === finger) finger = null; });
  // both held: the one pressed last counts, and the first again when it is let go (who holds Reel and is told "Pump it up" presses the other as well; before, that did nothing at all)
  let older = ''; const hands = () => { const up = grow.held || (!!finger && !pulled), back = reel.held || (!!finger && pulled); if (up !== back) older = up ? 'grow' : 'reel'; else if (!up) older = ''; const both = up && back; return { grow: both ? older === 'reel' : up, reel: both ? older !== 'reel' : back }; };

  /* ---------- the camera ---------- */
  let aspect = 1.6, share = 1, free = null, ticks = 0, still = 0, shake = 0, ending = 0, over = null, wave = 0, posed = null; const eye = { ready: false }, aim = {}, target = new THREE.Vector3(), PLACES = ['x', 'y', 's', 'tx', 'ty', 'ts', 'fov'], along = (v) => (v.ts - v.s) / Math.hypot(v.ts - v.s, v.tx - v.x, 1e-3);
  const measure = () => { free = hud.free(); if (free && free.height > 0) { aspect = free.width / free.height; share = ctx.height / free.height; } };
  const lens = (fov) => 2 * Math.atan(Math.tan(fov * mix(1, 0.7, clamp((aspect - 2.6) / 2)) * RAD / 2) * share) / RAD; // (a low, wide window: a phone on its side)
  const upright = () => clamp((1.15 - aspect) / 0.45); // 0 on a wide picture, 1 on an upright one
  function look(state, dt, time) {
    core.camera(state, aspect, aim); aim.ty -= 0.2; const tall = upright(); // (a little lower than the rules say: the tip stands nearer to the middle)
    // before the start and for the first two metres one leans over the vessel, from its side
    const w = Math.max(still, state.phase === 'in' ? 1 - smooth((state.tip - 0.7) / 1.9) : 0), put = (to, k) => { for (const name of PLACES) aim[name] = mix(aim[name], to[name], k); };
    if (w > 0) put({ x: mix(1.3, 1.02, tall), y: mix(1.32, 1.3, tall), s: mix(-1.55, -0.95, tall), tx: mix(-0.1, 0, tall), ty: mix(0.14, 0.1, tall), ts: mix(0.95, 1.2, tall), fov: mix(46, 58, tall) }, w);
    const flatly = clamp((aspect - 2.4) / 1.6); if (still > 0 && !over) put({ x: mix(1.75, 1.3, tall), y: mix(1.55, 1.9, tall), s: mix(-3.3, -3.3, tall), tx: mix(mix(-0.12, 0.35, flatly), -0.1, tall), ty: mix(mix(1.08, 1.2, flatly), 1.24, tall), ts: mix(0.2, 0.2, tall), fov: mix(46, 55, tall) }, smooth(still)); // before the start: the whole machine, and down the hall
    if (over === 'out') put({ x: mix(0.6, 0.6, tall), y: mix(0.36, 0.4, tall), s: mix(-1.75, -1.75, tall), tx: mix(0.98, 1.0, tall), ty: 0.235, ts: -0.62, fov: mix(23, 26, tall) }, 1); // it is out: on its stand on the table's rim, the hall behind it
    else if (over === 'left') put({ x: 0.34, y: 0.62, s: state.length - 1.5, tx: 0, ty: 0.24, ts: state.length + 0.2, fov: mix(38, 52, tall) }, 1); // it is still in there
    if (posed) { put(posed, 1); eye.ready = false; }
    const k = eye.ready ? 1 - Math.exp(-(still > 0 && still < 1 ? 7 : 11) * dt) : 1; for (const name of PLACES) eye[name] = eye.ready ? eye[name] + (aim[name] - eye[name]) * k : aim[name]; eye.ready = true;
    shake = Math.max(0, shake - dt * 0.09); const j = ctx.reducedMotion ? 0 : shake * shake * 14; camera.fov = lens(eye.fov);
    camera.position.set(eye.x + j * Math.sin(time * 71), eye.y + j * Math.sin(time * 83 + 1), -eye.s); camera.lookAt(target.set(eye.tx, eye.ty, -eye.ts)); camera.updateProjectionMatrix();
  }

  /* ---------- the second view ---------- */
  // While one plays: a picture of what one cannot see from here (who pinches the body, how far the ceiling is), in the interface's colours, at the lower left; on an upright
  // phone on the right under the plates. Before the start the same camera shows whom one is going to fetch, on the machine's own large screen.
  const GOAL = { x: 0.44, y: 0.36, tx: -0.02, ty: 0.21, fov: 25 }, second = { shown: 0, view: {}, last: null, kind: null }, old = { p: new THREE.Vector3(), q: new THREE.Quaternion(), view: new THREE.Vector4(), clear: new THREE.Color(), size: new THREE.Vector2() };
  const tones = getComputedStyle(hud.root.querySelector('.rh') || hud.root), tint = (name, other) => new THREE.Color(((tones.getPropertyValue(name).trim() || other).match(/^#[0-9a-f]{6}/i) || [other])[0]), edge = { line: tint('--white', '#ffffff'), bar: tint('--accent', '#72c92b'), deep: tint('--glass-deep', '#0b1118') }; let box = null;
  function from(v, ratio, hide, does) { // one picture from another place: without what is only in its way
    old.p.copy(camera.position); old.q.copy(camera.quaternion); const { fov, aspect: was } = camera, off = camera.view?.enabled; if (camera.view) camera.view.enabled = false; camera.fov = v.fov; camera.aspect = ratio; camera.position.set(v.x, v.y, -v.s); camera.lookAt(target.set(v.tx, v.ty, -v.ts)); camera.updateProjectionMatrix();
    const spare = [...hide, stand.group, sparks.mesh, screen.group].filter((one) => one.visible), shadows = renderer.shadowMap.autoUpdate; for (const one of spare) one.visible = false; duct.second(true); body.second(true); renderer.shadowMap.autoUpdate = false; hall.draw(v.s, along(v)); does(); renderer.shadowMap.autoUpdate = shadows; duct.second(false); body.second(false); for (const one of spare) one.visible = true; hall.draw(eye.s, along(eye));
    camera.fov = fov; camera.aspect = was; if (camera.view) camera.view.enabled = !!off; camera.position.copy(old.p); camera.quaternion.copy(old.q); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function drawScreen(state) { const end = state.length; renderer.getClearColor(old.clear); const alpha = renderer.getClearAlpha(); from({ ...GOAL, s: end - 1.05, ts: end + 0.16 }, screen.ratio, [body.group], () => { renderer.setRenderTarget(screen.target); renderer.clear(); renderer.render(scene, camera); renderer.setRenderTarget(null); }); renderer.setClearColor(old.clear, alpha); }
  function drawSecond(dt, on) {
    second.shown = ctx.reducedMotion ? (on ? 1 : 0) : clamp(second.shown + (on ? dt : -dt) / 0.15); box = null; if (second.shown <= 0 || !second.last || !free) return;
    const upright = hud.look?.layout === 'tall', k = upright ? 1 : clamp(Math.min(ctx.width / 1440, ctx.height / 900), 0.78, 1.6), wide = Math.round(upright ? Math.min(ctx.width * 0.38, 260) : Math.min(330 * k, (free.height - 56) * 1.6)), high = Math.round(wide / 1.6), away = (1 - smooth(second.shown)) * (wide + 60 * k), x = Math.round(upright ? ctx.width - wide - 14 + away : Math.max(16, 62 * k) - away), top = Math.round(upright ? free.y + (ctx.width < 345 ? 46 : clamp(free.height - high - 12, 12, 42)) /* (under the line of the words that flash) */ : Math.min(ctx.height - high - Math.max(18, 54 * k), free.height < 300 ? free.y + 52 : 1e4)); if (free.height < high + 12) return;
    box = { x, y: top, width: wide, height: high }; renderer.getSize(old.size); renderer.getViewport(old.view); renderer.getClearColor(old.clear); const alpha = renderer.getClearAlpha(), auto = renderer.autoClear, y = old.size.y - top - high; renderer.autoClear = false; renderer.setScissorTest(true);
    const plate = (px, py, w, h, color) => { renderer.setViewport(px, py, w, h); renderer.setScissor(px, py, w, h); renderer.setClearColor(color, 1); renderer.clear(true, true, false); }; plate(x - 3, y - 3, wide + 6, high + 6, edge.line); plate(x - 3, y - 9, wide + 6, 6, edge.bar); plate(x, y, wide, high, edge.deep);
    from(second.last, wide / high, second.kind === 'roof' ? [body.group] : [body.parts.far, body.parts.inner, body.parts.shade], () => { renderer.setViewport(x, y, wide, high); renderer.setScissor(x, y, wide, high); renderer.clearDepth(); renderer.render(scene, camera); }); // (at the ceiling one looks past the robot, away from the body)
    renderer.setScissorTest(false); renderer.setViewport(old.view); renderer.autoClear = auto; renderer.setClearColor(old.clear, alpha);
  }

  /* ---------- what goes on beside the rules ---------- */
  let word = '', stands = 0, quietFor = 0, told = 0, warned = false, band = [0, 0], label = 'Grow', facing = false, shutNow = [], beatTold = 9, mouth = false, second10 = 99; const air = {};
  function tidy() { finger = null; eye.ready = still > 0; ending = 0; over = null; wave = 0; shake = 0; second.shown = 0; second.last = null; word = ''; stands = quietFor = told = 0; warned = false; facing = mouth = false; shutNow = []; beatTold = 9; second10 = 99; duct.reset(); toy.reset(); sparks.reset(); duct.way(false); if (label !== 'Grow') grow.label(label = 'Grow'); sound.set({ breath: [0, 0], creak: [0], motor: [0, 0], fan: [0, 0], steam: [0] }); }
  const clock = (left) => `${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`, way = (state) => (state.pieceIn + 8 - state.pieceOut) / PIECES, gone = (state) => (state.carrying ? ['Out', `${Math.round(100 * clamp(1 - state.tip / state.length))}%`] : ['In', `${Math.round(100 * Math.min(1, state.reach / state.length))}%`]), nearness = (state, s) => clamp(1 - Math.abs(s - state.tip) / 9) ** 1.6;
  function update(dt) {
    const state = ctx.runner.state; if (!state) return; const course = core.layout(state.seed); sound.set(voicesOf(state, course));
    let loud = null; for (const g of course.gates) { const { blocked } = state.gates[g.index], was = shutNow[g.index]; shutNow[g.index] = blocked; const near = nearness(state, g.a); if (blocked && was === false && g.kind === 'press' && near > Math.max(0.03, loud ? loud.near : 0)) loud = { near, rate: 1 + 0.05 * (g.index % 3) }; }
    if (loud) audio.cue('thud', { gain: 0.1 + 0.9 * loud.near, rate: loud.rate });
    if (state.phase === 'out') { const left = state.beat.at - state.time, k = Math.ceil(left / 0.25); if (k !== beatTold && k >= 1 && k <= 3 && left < 0.75) audio.cue('tock', { rate: 1.32 - 0.12 * k, gain: 0.9 }); beatTold = k; }
    // the gauge asks for what the body needs now
    if (Math.abs(state.want[0] - band[0]) + Math.abs(state.want[1] - band[1]) > 0.004) gauge.band(band = [...state.want]);
    gauge.set(Math.round(state.air * 200) / 200, { words: state.air < state.want[0] ? 'Soft' : state.air > state.want[1] ? 'Tight' : 'Good' });
    const name = state.phase === 'out' || (state.phase === 'done' && state.carrying) ? 'Pump' : 'Grow'; if (name !== label) grow.label(label = name);
    // a word for who is stuck
    const now = core.cue(state), late = now === 'Let go'; if (word === 'Wait' && now !== 'Wait' && state.phase === 'in' && state.act !== 'grow') { hud.flash(core.shutAhead(state) ? '' : 'Now', { seconds: 0.7, kind: 'good' }); quietFor = 1; } // (whoever waits as told is told when to go on; before, the word outlasted what was shut)
    if (now !== word) { word = now; stands = 0; } else stands += dt; quietFor -= dt;
    if (late) { if (!stands && state.creak < 0.4) told += 1; if (!warned && state.creak > Math.min(0.42, 0.12 * (told - 1))) { warned = true; quietFor = 1.6; hud.flash(word, { seconds: 0.8, kind: 'miss' }); } } // at the first creak, with a second left; to those who have let go a few times a little later, until they burst it again
    else { warned = false; if (word && stands > (state.phase === 'touch' ? 0 : 0.6) && quietFor <= 0) { hud.flash(word, { seconds: 1.3 }); quietFor = 2.6; } }
    // the last ten seconds are counted: said once, then a tick for each, higher for the last three
    const sec = Math.ceil(state.left); if (sec !== second10 && !state.done && sec <= 10 && sec > 0) { if (sec === 10 || second10 > 10) { hud.flash('10 seconds', { seconds: 1.2, kind: 'miss' }); quietFor = 1.6; } audio.cue('tock', { rate: sec <= 3 ? 1.5 : 1.2, gain: sec <= 3 ? 0.9 : 0.6 }); } second10 = sec;
  }

  let bursts = 0; const heard = {}, once = (name, does) => { const { time } = ctx.runner.state; if (heard[name] === time) return null; heard[name] = time; return does; }; // three things that shut on the same beat make one sound, not one three times as loud
  const react = {
    piece: ({ many }) => ({ sound: 'good', rate: 1 + 0.06 * (many - 1), gain: 0.8 }),
    close: ({ by }) => ({ sound: 'good', rate: 1.26, flash: CLOSE[by], tone: 'good' }),
    hit: ({ by, seconds }) => ({ sound: by === 'fold' ? 'flop' : by === 'steam' ? 'puff' : 'clack', flash: `${HIT[by]}! Lost ${seconds} seconds`, tone: 'miss', hit: true }),
    burst: ({ seconds }) => ({ sound: 'pop', flash: bursts++ ? `Burst! Lost ${seconds} seconds` : 'Burst: too much air', tone: 'miss', hit: true }), // (the first time it says why)
    pinch: ({ s }) => once('pinch', { sound: 'squeak', gain: 0.4 + 0.6 * nearness(ctx.runner.state, s) }), free: () => once('free', { sound: 'puff', gain: 0.7 }), kink: { sound: 'flop', gain: 0.6 }, stuck: ({ by }) => (by === 'kink' ? null : { sound: 'pat', gain: 0.7 }),
    door: { sound: 'tock', rate: 0.8 }, shutter: { sound: 'siren', gain: 0.7, flash: 'Shutter!' }, shut: ({ s }) => once('shut', { sound: 'clack', rate: 0.8, gain: 0.3 + 0.7 * nearness(ctx.runner.state, s) }),
    crack: 'crack', floor: 'tumble', land: 'pat', touch: { sound: 'chirp', flash: 'Now reel' }, grab: { sound: 'siren', flash: 'Got it. Run!', tone: 'good' },
    lost: ({ by }) => ({ flash: by === 'time' ? 'Time is up' : 'The roof!', tone: 'miss' }),
    beat: ({ to }) => ({ sound: 'slab', gain: 0.35 + 0.65 * nearness(ctx.runner.state, to) }),
  };
  function happen(events, state) {
    for (const e of events) {
      if (e.type === 'close') sparks.burst(core.layout(state.seed), e, state); else if (e.type === 'hit' || e.type === 'burst') { shake = 0.07; if (e.type === 'burst') told = 0; } else if (e.type === 'beat' && state.phase !== 'touch') shake = Math.max(shake, 0.02 + 0.035 * nearness(state, e.to));
      else if (e.type === 'home') { over = 'out'; ending = 0; second.shown = 0; eye.ready = false; } else if (e.type === 'lost') { ending = 0; if (!state.carrying && e.by === 'time') { over = 'left'; eye.ready = false; } else over = 'held'; second.shown = 0; }
    }
  }

  // for the checks, the film and the pictures of the tiles: where the tip stands in the picture, the free part of it, the eye; pose({ x, y, s, tx, ty, ts, fov }) puts the eye there; view: where the second picture stands
  let shown = null; const probe = new THREE.Vector3(); globalThis.__vine = { spot: () => { if (!shown) return null; probe.set(0, 0.16, -shown.tip).project(camera); return [(probe.x + 1) / 2 * ctx.width, (1 - probe.y) / 2 * ctx.height]; }, free: () => free, eye: () => ({ ...eye, turn: shown?.turn ?? 0 }), pose: (place) => { posed = place || null; }, view: () => box }; ctx.own({ dispose() { shown = null; delete globalThis.__vine; } });
  return {
    music: { heat: (s) => (s.phase === 'in' ? 0.05 + 0.95 * Math.min(1, Math.max(0, s.speed) / 1.8) : 0) }, // (grows with the vine; the way out has a beat of its own)
    core, film: FILM, view: core.view, angles: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => core.VIEW.gates + 2 * i + 1),
    modes: [['three', 'Triple', 'Steady', ''], ['plain', 'Plain', 'Quick, soft', 'Quicker but soft: everything holds it. Hold to grow, grab it, get out.'], ['bamboo', 'Bamboo', 'Stiff, slow', 'Stiff but slower: hard to pinch. Hold to grow, grab it, get out.']].map(([value, label, note, line]) => ({ value, label, note, ...(line && { line }), picture: new URL(`../../${ASSETS}${value}.webp`, import.meta.url).href })),
    options: (mode) => ({ body: mode }), input: hands, linger: 1.7, demo: { skill: 0.9, words: 'Autopilot playing' },
    enter: measure, resize: measure, again: tidy, update, react,
    draw({ view, state: exact, events, dt, time, phase }) {
      // on the start picture the body already lies in the duct; while the lamps count down the spool takes it back
      const was = still; if (phase === 'start' || phase === 'loading') still = 1; else if (phase === 'countdown') still = Math.max(0, still - dt / 1.5); else still = 0; if (was === 1 && still === 0 || still === 1 && was < 1) eye.ready = false;
      const state = shown = core.between(exact, view); if (still > 0) { const k = smooth(still); state.tip = mix(state.tip, POSTER, k); state.air = mix(state.air, 0.72, k); state.slack = 0; }
      if (ctx.reducedMotion) state.turn = state.turn > 0 ? 1 : 0; const turnedNow = state.turn > 0.5; if (turnedNow !== facing) { facing = turnedNow; duct.way(facing); if (ctx.reducedMotion) eye.ready = false; }
      happen(events, state); if (over) ending += dt;
      measured(); look(state, dt, time); second.last = core.inset(state, second.view) || second.last; if (state.look.kind) second.kind = state.look.kind;
      hall.draw(eye.s, along(eye)); duct.draw(state, { time, dt, eye: eye.s, between: over ? null : [Math.min(eye.s, state.tip), Math.max(eye.s, state.tip)] }); stand.group.visible = state.tip < 6.5 || state.phase !== 'in'; stand.shade(state.tip < 5 || !!over); stand.fine(state.tip < (second.shown > 0 && still === 0 ? 4 : 9) || !!over); stand.draw(core.spool(state), state.tip / state.length); body.draw(state, time, { reduced: ctx.reducedMotion }); sparks.draw(dt);
      poseToy(state, dt, time); toy.shade(!!over || still > 0 || state.length - state.tip < 5);
      if (phase === 'running' || phase === 'attract') lamps.set(way(state));
      const lit = over === 'out' ? [0.4, 0.2, 0.5] : [0.2, 0.3, -(mix(state.tip, 0.4, still) + (state.turn > 0.5 ? -0.6 : 0.6))]; light.follow(lit, 3.4); duct.shade(-lit[2]);
      
    },
    compile() { duct.build(ctx.runner.state?.seed ?? 1); return [[scene, camera], [scene, camera, screen.target]]; }, // (the duct is laid when a run is known; the machine's own large screen shows a picture of the same place)
    render({ renderer: r, scene: s, camera: c, dt }) { const state = ctx.runner.state; screen.group.visible = still > 0 || !!over; if (state && still > 0) drawScreen(state); r.render(s, c); drawSecond(dt, !!state && !over && still === 0 && (!!state.look.kind && (state.look.kind !== 'roof' || !second.last || second.last.s > 0.9) && (ctx.phase === 'running' || ctx.phase === 'attract'))); },
    display: (state) => ({ big: Math.round(state.score), plate: gone(state), glass: `${clock(state.left)} left`, label: `${Math.floor(state.left)} seconds left` }),
    facts: (s) => [[Math.round(s.score).toLocaleString('en-US'), 'Score'], gone(s).reverse(), [clock(s.left), 'Left']],
    outcome: (r) => ({ text: r.ok ? 'Out in time, with the robot.' : r.ended === 'roof' ? 'The roof was faster. Stay ahead of it.' : r.grabbed ? 'Time is up, so close to the way out.' : 'Time is up. The robot is still in there.',
      rows: [r.ok ? { name: 'Time left', value: clock(r.left), me: true } : { name: r.grabbed ? 'Way out' : 'Way in', value: `${Math.round(100 * (r.grabbed ? r.out : r.share))}%`, me: true }, { name: 'Close calls', value: String(r.near) }, { name: 'Hits', value: String(r.hits + r.bursts), bad: r.hits + r.bursts > 0 }] }),
  };

  function measured() { if (ticks++ % 20 === 0) measure(); }
  function poseToy(state, dt, time) {
    const { group } = toy, reduced = ctx.reducedMotion;
    if (over === 'out') { // out of the vessel's mouth, over the edge of the table and onto a dark plate that lies even in the white rim; the plate is a lift: only with the robot on it does it come up as a stand, and there it waves. The picture cuts to it in the middle of its leap
      const since = ending + 0.46 + 0.06 * upright(), k = reduced ? 1 : clamp((since - 0.12) / 0.62), q = smooth(k), lifted = reduced ? 1 : smooth((since - 0.84) / 0.5), floor = mix(-0.0015, 0.054, lifted); toy.plinth.position.y = floor; group.position.set(mix(0, 1.0, q), mix(0.06, floor, q) + 0.62 * 4 * k * (1 - k) * 0.5, -mix(0.02, -0.62, q)); group.rotation.set(0, mix(Math.PI, -0.12, q) + (reduced ? 0 : 0.5 * Math.sin(Math.max(0, since - 1.6) * 0.55)), 0); wave = clamp((since - (reduced ? 0.85 : 1.15)) / 0.25); if (k === 1 && !mouth) { mouth = true; audio.cue('pat', { gain: 0.8 }); audio.cue('chirp', { delay: 0.12 }); }
      toy.plinth.visible = true; toy.pose({ time, dt, held: 1, wave: wave * (1 - clamp((since - 3.4) / 0.6)), look: 0, duck: since < 0.2 || (k === 1 && since < 0.88) ? 0.7 : 0, reduced }); return;
    }
    toy.plinth.visible = false; group.rotation.set(0, 0, 0); const s = core.toyAt(state), held = state.carrying ? 1 : 0, close = smooth((6 - (state.length - state.tip)) / 4), soon = state.beat.at - state.time;
    group.position.set(0, held || state.taking > 0 ? 0.035 * smooth(state.taking) : 0, -(s + mix(0.14, 0.03, smooth(state.taking)))); if (held) group.position.y += core.bodyAt(state, Math.max(0, state.tip - 0.02), air).y - air.tall;
    if (over) wave = clamp(ending - 0.4); const lamp = over === 'held' && state.ended === 'roof' ? (ending < 0.7 ? 0.05 : 1) : 1;
    toy.pose({ time: reduced ? 0 : time, dt, near: still > 0 ? 1 : close, held, wave: over ? wave : 0, look: held ? Math.PI : 0, duck: held && soon < 0.25 && soon > -0.1 ? 1 : 0, lamp, reduced });
  }
}

// A few bright splinters where something just missed the tip.
function createSparks(THREE) {
  const N = 40, geometry = new THREE.BoxGeometry(0.008, 0.008, 0.07), paint = [1, 0.62, 0.2], count = geometry.attributes.position.count; geometry.deleteAttribute('uv'); geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(3 * count).map((unused, i) => paint[i % 3]), 3)); geometry.setAttribute('wear', new THREE.BufferAttribute(new Float32Array(3 * count).map((unused, i) => [0.4, 0, 5][i % 3]), 3));
  const mesh = new THREE.InstancedMesh(geometry, paintMaterial(), N), list = [], m = new THREE.Matrix4(), p = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), size = new THREE.Vector3(), forward = new THREE.Vector3(0, 0, 1), random = dice(77); mesh.count = 0; mesh.frustumCulled = false;
  return { mesh, reset() { list.length = 0; mesh.count = 0; },
    burst(duct, event, state) { const at = event.by === 'roof' ? [0, 0.35] : event.by === 'fan' ? [0, 0.42] : [0, 0.2]; for (let i = 0; i < 20 && list.length < N; i++) { const side = random() < 0.5 ? -1 : 1; list.push({ x: at[0] + side * (0.2 + 0.12 * random()), y: at[1] + 0.2 * random(), z: -(state.phase === 'in' ? event.s : state.tip) + (random() - 0.5) * 0.4, vx: side * (0.6 + 1.6 * random()), vy: 0.8 + 1.8 * random(), vz: (random() - 0.5) * 2.4, age: 0, life: 0.25 + 0.3 * random() }); } },
    draw(dt) { let n = 0; for (let i = list.length - 1; i >= 0; i--) { const a = list[i]; a.age += dt; if (a.age > a.life) { list.splice(i, 1); continue; } a.vy -= 7 * dt; a.x += a.vx * dt; a.y = Math.max(0.01, a.y + a.vy * dt); a.z += a.vz * dt; const k = 1 - a.age / a.life; mesh.setMatrixAt(n++, m.compose(p.set(a.x, a.y, a.z), q.setFromUnitVectors(forward, v.set(a.vx, a.vy, a.vz).normalize()), size.set(k, k, 0.5 + 0.9 * k))); } mesh.count = n; mesh.instanceMatrix.needsUpdate = true; } };
}
