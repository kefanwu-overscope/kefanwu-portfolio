// The frame every play runs in: it fetches the play, walks the camera there, gives it a context to build with, leads it from the start screen
// to the result, drives its rules and its drawing, and takes everything away again. The interface is written down in
// tools/studio-play-20270119/README.md; a play uses only that. Loaded by shell.js when the first play opens.
import * as THREE from 'three';
import { createRunner, MOST_SECONDS } from './runner.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createHud, loadLook, loadSheet } from './hud.js';
import { createMusic } from './music.js';
import { MUSIC } from './names.js';
import { createModels } from './models.js';
import { film } from './light-film.js';
import { sparingShadows } from './light-shadow.js';
import { warm } from './drive-warm.js';
import { compileUntil, lightStage, fitView, cameraAt, createOrbit, rayFrom, pickAt, planeAt } from './stage.js';
import { AdaptiveQuality, GpuFrameTimer } from '../../experience-quality.js?v=game-performance-20261022';

const DARK = 0x0b0c0e, WALK_SECONDS = 0.3, WALK_MOST = 2.4, KEPT_FRAMES = 3600;
const LAMP_SECONDS = 0.7, UNTOUCHED_SECONDS = 6, LINGER_SECONDS = 0.6, DISPLAY_SECONDS = 0.1; // 3, 2, 1; until the bot shows the game; from the last event to the result; between two figures
const BESTS = 'kw-arcade-best'; // localStorage: { "pool/table": 120, ... }. No names, nothing leaves this browser.
const abortError = () => new DOMException('The play was left.', 'AbortError');

/* ---------- what is to be taken away ---------- */
const MAPS = (material) => [...Object.values(material), ...Object.values(material.uniforms || {}).map((uniform) => uniform?.value)].filter((value) => value?.isTexture);
function gather(root, into) {
  root.traverse((object) => {
    if (object.isLight || object.isInstancedMesh || object.isBatchedMesh || object.isSkinnedMesh) into.add(object.isSkinnedMesh ? object.skeleton : object);
    if (object.geometry) into.add(object.geometry);
    for (const material of [object.material, object.customDepthMaterial, object.customDistanceMaterial].flat()) if (material) { into.add(material); for (const map of MAPS(material)) into.add(map); }
  });
  for (const map of [root.background, root.environment]) if (map?.isTexture) into.add(map);
  return into;
}

// Nearly every game lights its things with a picture of its surroundings, which three.js softens with shaders of its own; the first game stood still for a third of a second
// while the last of them was built. They are built here in the background, while the visitor looks round the hall, and kept.
let softened = null;
export function prepare({ renderer, lowTier = false }) { // (the size of the picture is written into the shader: 256 nearly everywhere, 512 for the guitars on a computer)
  const soft = (size) => warm(renderer, (gl) => { const scene = new THREE.Scene(), maker = new THREE.PMREMGenerator(gl); scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ side: THREE.BackSide }))); return maker.fromScene(scene, 10 / size, 0.1, 100, { size }); }).catch(() => {});
  return (softened ||= soft(256).then(() => (lowTier ? null : soft(512))));
}

const fetchPlay = (entry) => import(new URL(entry.module || `./${entry.key}.js`, import.meta.url).href);
// A visitor stands at a machine or walks there: a game that has long work of its own before its first picture (a shader the driver needs two seconds for, a landscape) may begin it, module.early({ renderer, lowTier, width, height,
// signal, hurry }). It works in small pieces until hurry() says that somebody has pressed Play. What it gives back has dispose(); the game finds it as ctx.early, or null, and then does the same itself.
let begun = null;
const drop = () => { const one = begun; begun = null; one?.stop.abort(); one?.made?.dispose?.(); };
export async function early(play, host) { // (play null: nobody stands there any more)
  if (!play) { drop(); return; }
  if (begun?.key === play.key) return; drop(); host.renderer.domElement.addEventListener('webglcontextlost', drop, { once: true }); const mine = begun = { key: play.key, stop: new AbortController(), made: null, taken: false };
  try { const module = await fetchPlay(play); if (begun !== mine || mine.taken) return; mine.made = module.early?.({ renderer: host.renderer, lowTier: !!host.lowTier, width: window.innerWidth, height: window.innerHeight, signal: mine.stop.signal, hurry: () => mine.taken }) || null; } catch (error) { console.warn('[play] not begun early', error); }
}
function take(key) { if (begun?.key !== key) { drop(); return null; } const one = begun; begun = null; one.taken = true; return one.made; }

export function createFrame(host, { plays }) {
  const { renderer, canvas } = host;
  // One scene and one camera serve every stage in turn: three keeps the picture behind clear materials for each scene and camera it has
  // drawn, so new ones each time would leave one behind for good.
  const stageScene = new THREE.Scene(), stageCamera = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
  let session = null, lastMemory = null, nextOptions = {}, ending = null;

  const counts = () => ({ geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, programs: renderer.info.programs?.length ?? 0 });
  const reduced = () => !!host.reducedMotion?.();

  /* ---------- the best score of each game, kept in this browser ---------- */
  const bests = (() => { try { const kept = JSON.parse(localStorage.getItem(BESTS)); return kept && typeof kept === 'object' && !Array.isArray(kept) ? kept : {}; } catch { return {}; } })();
  // (a mode may keep one for each thing it lets one choose: `record(values)` says under which word, from the values of its rows. put: other values than the chosen)
  const bestKey = (s, mode = s.mode?.value, put = null) => { const own = s.play?.modes?.find((one) => one.value === mode), word = (own ?? s.play)?.record?.({ ...valuesOf(s, own), ...put }); return [s.key, mode, word].filter((one) => one !== undefined && one !== null).join('/'); };
  const bestOf = (s, mode, put) => { const kept = bests[bestKey(s, mode, put)]; return Number.isFinite(kept) ? kept : null; };
  // (without storage, in a private window or when it is full, the best holds until the page is left)
  function keepBest(s, value, stored = true) { if (value === null) delete bests[bestKey(s)]; else bests[bestKey(s)] = value; if (stored) try { localStorage.setItem(BESTS, JSON.stringify(bests)); } catch {} }

  /* ---------- the address: ?play=<key>&mode=<value>, and the browser's own Back ---------- */
  // (mode only where it is not the first of its play)
  function address(key, mode) { const url = new URL(location.href); url.searchParams.delete('mode'); if (key) url.searchParams.set('play', key); else { url.searchParams.delete('play'); url.searchParams.delete('seed'); } if (key && mode) url.searchParams.set('mode', mode); return url; }
  function remember(s, direct) {
    s.pushed = !direct;
    try { history[direct ? 'replaceState' : 'pushState']({ ...history.state, studioPlay: s.key }, '', address(s.key, s.wish)); } catch { s.pushed = false; }
  }
  // Resolves when the browser stands on the entry that is left: it steps back a moment later, not at once.
  function forget(s, way) {
    if (way === 'none' || history.state?.studioPlay !== s.key) return null;
    // The entry this play pushed is stepped off; one that was there before it is only cleared.
    if (way === 'back' && s.pushed) return new Promise((resolve) => {
      const done = () => { clearTimeout(late); window.removeEventListener('popstate', done); resolve(); }, late = setTimeout(done, 500);
      window.addEventListener('popstate', done); history.back();
    });
    const { studioPlay, ...state } = history.state;
    try { history.replaceState(state, '', address(null)); } catch {}
    return null;
  }
  function onPop() {
    const key = history.state?.studioPlay || null;
    if (session && !session.leaving && session.key !== key) void close({ history: 'none' });
    else if (!session && key && host.room !== null) { const play = plays.find((one) => one.key === key); if (play) void open(play, { history: 'kept' }); }
  }
  window.addEventListener('popstate', onPop);

  /* ---------- the camera's walk in the room ---------- */
  // A spring without overshoot: it starts and lands softly, and its goal may change on the way.
  function walk(s, to, { cut = reduced() } = {}) {
    const { camera } = host.room;
    s.walk?.resolve(false);
    if (cut) { place(s, to); s.walk = null; return Promise.resolve(true); }
    const ahead = new THREE.Vector3(); camera.getWorldDirection(ahead);
    const from = s.look || camera.position.clone().addScaledVector(ahead, Math.max(0.2, camera.position.distanceTo(to.target)));
    return new Promise((resolve) => {
      s.walk = { position: to.position.clone(), target: to.target.clone(), look: from.clone(), eye: camera.position.clone(), speedEye: s.walk?.speedEye || new THREE.Vector3(), speedLook: s.walk?.speedLook || new THREE.Vector3(), seconds: 0, resolve };
    });
  }
  function place(s, { position, target }) {
    const { camera } = host.room;
    camera.position.copy(position); camera.lookAt(target); camera.updateMatrixWorld(); s.look = target.clone();
  }
  const reach = new THREE.Vector3(), push = new THREE.Vector3();
  function spring(now, speed, goal, dt) {
    const omega = 2 / WALK_SECONDS, x = omega * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    reach.copy(now).sub(goal); push.copy(speed).addScaledVector(reach, omega).multiplyScalar(dt);
    speed.addScaledVector(push, -omega).multiplyScalar(k); now.copy(goal).add(reach.add(push).multiplyScalar(k));
  }
  function advanceWalk(s, dt) {
    const w = s.walk; if (!w) return;
    w.seconds += dt; spring(w.eye, w.speedEye, w.position, dt); spring(w.look, w.speedLook, w.target, dt);
    const there = w.seconds > WALK_MOST || (w.eye.distanceTo(w.position) < 0.0015 && w.look.distanceTo(w.target) < 0.0015);
    place(s, there ? { position: w.position, target: w.target } : { position: w.eye, target: w.look });
    if (there) { s.walk = null; w.resolve(true); }
  }

  /* ---------- the context a play builds with ---------- */
  function contextFor(s) {
    const { play, hud, input, audio } = s, room = host.room;
    const own = (thing) => { if (thing) s.owned.add(thing); return thing; };
    const size = () => ({ width: window.innerWidth, height: window.innerHeight });
    const camera = () => (s.view === 'stage' || !room ? ctx.stage.camera : room.camera);
    const roomBox = () => { const { box } = s.exhibit; return { center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()) }; };
    const given = room && {
      scene: room.scene, camera: room.camera, floorY: room.floorY ?? 0, lights: room.lights || {},
      get exhibit() { return s.exhibit && { root: s.exhibit.root, model: s.exhibit.model || s.exhibit.root, box: s.exhibit.box.clone(), ...roomBox() }; },
      find: (name) => room.exhibit?.(name) || null,
      add(object) { room.scene.add(object); s.added.add(object); room.changed?.({ geometry: true }); return object; },
      keep(object) { if (!object.parent) room.scene.add(object); s.added.delete(object); s.kept.add(object); room.changed?.({ geometry: true }); return object; },
      hide(object, hidden = true) { if (!s.hidden.has(object)) s.hidden.set(object, object.visible); object.visible = !hidden; room.changed?.({ geometry: true }); },
      changed: (what = { shadows: true }) => room.changed?.(what),
      moving(objects) { s.moving = [objects].flat(); room.moving?.(s.moving); },
      // where the walk up to the exhibit ends, for ctx.orbit or a walk elsewhere
      get view() { return s.approach; },
      walk: (view, options) => { const to = view.position ? view : cameraAt(view, room.camera); return walk(s, to, options); },
    };
    const ctx = {
      THREE, key: s.key, play, renderer, signal: s.abort.signal, lowTier: !!host.lowTier, room: given, hud, input, audio, music: s.music, own,
      models: null,
      get reducedMotion() { return reduced(); },
      get width() { return window.innerWidth; }, get height() { return window.innerHeight; }, get pixelRatio() { return renderer.getPixelRatio(); },
      get view() { return s.view; }, get camera() { return camera(); }, get runner() { return s.runner; }, get seed() { return s.seed; },
      // seconds since it was entered; it stands still in a pause and while the page is hidden
      get time() { return s.time; },
      get stage() {
        if (!s.stage) {
          stageCamera.fov = 42; stageCamera.near = 0.05; stageCamera.far = 200; stageCamera.position.set(0, 1, 3); stageCamera.up.set(0, 1, 0); stageCamera.aspect = window.innerWidth / window.innerHeight; stageCamera.updateProjectionMatrix();
          stageScene.background = new THREE.Color(DARK);
          s.stage = { scene: stageScene, camera: stageCamera, centered: false, light: (options = {}) => lightStage({ scene: stageScene, renderer, own, lowTier: !!host.lowTier, ...options }), shadows: { moved: () => s.shade?.moved() } };
        }
        return s.stage;
      },
      show: (view) => show(s, view),
      fit(options) { const cam = options.camera || camera(); return fitView({ fov: cam.fov, ...size(), rects: hud.spaces(), ...options }); },
      place(view, cam = camera()) { const { position, target } = view.position ? view : cameraAt(view, cam); cam.position.copy(position); cam.lookAt(target); cam.updateMatrixWorld(); if (cam === room?.camera) s.look = target.clone(); },
      orbit(options) { const made = createOrbit({ camera: camera(), input, ...options }); s.orbits.add(made); return made; },
      ray: (pointer, cam = camera()) => rayFrom(pointer, cam), pick: (pointer, objects, cam = camera()) => pickAt(pointer, cam, objects), plane: (pointer, plane, cam = camera()) => planeAt(pointer, cam, plane),
      cursor(name) { if (hud.surface.style.cursor !== name) hud.surface.style.cursor = name; },
      progress: (share) => { s.made = Math.max(s.made, Math.min(1, share || 0)); coming(s); },
      finish: (result) => finish(s, result), again: () => again(s), back: () => close(), openProject: () => openProject(s),
      // what the buttons do, for a play or a skin that draws them itself: start (also again), resume, pause, menu (the start screen), mode(value), setting(value), sound(on), project, back, retry
      act: s.act, get skin() { return hud.skin; },
      // which game of this play is on (modes); the best score of this or another of them, or null
      get mode() { return s.mode?.value ?? null; }, get setting() { return settingOf(s); }, best: { get: (mode) => bestOf(s, mode) }, get phase() { return s.phase; },
      event: (one) => { s.told.push(one); },
    };
    ctx.early = s.early; s.early = null; if (ctx.early) own(ctx.early);
    ctx.models = createModels({ signal: s.abort.signal, own });
    return ctx;
  }

  /* ---------- the room or the stage ---------- */
  function saveRenderer() {
    const color = renderer.getClearColor(new THREE.Color()), shadows = renderer.shadowMap;
    const kept = { color, alpha: renderer.getClearAlpha(), ratio: renderer.getPixelRatio(), toneMapping: renderer.toneMapping, exposure: renderer.toneMappingExposure, auto: renderer.autoClear, sort: renderer.sortObjects, clip: renderer.localClippingEnabled,
      shadows: [shadows.enabled, shadows.type, shadows.autoUpdate], transmission: renderer.transmissionResolutionScale, target: renderer.getRenderTarget(), planes: renderer.clippingPlanes };
    return () => {
      renderer.setRenderTarget(kept.target); renderer.setClearColor(kept.color, kept.alpha); renderer.toneMapping = kept.toneMapping; renderer.toneMappingExposure = kept.exposure; renderer.autoClear = kept.auto; renderer.sortObjects = kept.sort;
      renderer.localClippingEnabled = kept.clip; renderer.clippingPlanes = kept.planes; renderer.transmissionResolutionScale = kept.transmission;
      const { shadowMap } = renderer; // (asked for again: a context lost and restored in between brought a new one)
      [shadowMap.enabled, shadowMap.type, shadowMap.autoUpdate] = kept.shadows; shadowMap.needsUpdate = true;
      renderer.setScissorTest(false); renderer.setPixelRatio(kept.ratio); renderer.setSize(window.innerWidth, window.innerHeight);
    };
  }
  const baseRatio = () => host.pixelRatio ? host.pixelRatio(window.innerWidth, window.innerHeight) : Math.min(2, window.devicePixelRatio || 1);
  function sizeStage(s) {
    renderer.setPixelRatio(baseRatio() * s.scale); renderer.setSize(window.innerWidth, window.innerHeight);
    const { camera } = s.ctx.stage; if (camera.isPerspectiveCamera) { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); }
  }
  // The curtain closes: at once with a copy of the picture that stands, so that hall and stage pass into each other with no dark in between (host.still(paint) paints and gives the copy), or with the dark.
  async function cover(s, paint, seconds) {
    const curtain = s.hud.root.querySelector('.play-curtain'); let kept = null; if (!document.hidden && !s.manual && !s.broken) try { kept = host.still?.(paint) || null; } catch {}
    if (kept) kept.style.cssText = 'display: block; width: 100%; height: 100%;'; curtain.replaceChildren(...(kept ? [kept] : [])); await s.hud.curtain(true, kept ? 0 : seconds);
  }
  async function uncover(s) { const kept = s.hud.root.querySelector('.play-curtain').firstChild; await s.hud.curtain(false, kept ? 0.34 : undefined); kept?.remove(); }
  // The film the picture is made on: a play (or one of its modes) that says `film` has the arcade's own (light-film.js), any other the project pages' curve and exposure.
  function tones(s, first = false) {
    const look = part(s, 'film'); if (look) film(renderer, look); else if (first || s.filmed) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; }
    s.filmed = !!look;
  }
  // The shadows' own picture is drawn when something has moved (light-shadow.js); `shadows: 'always'`: for every frame. (asked for again: a context lost and restored in between brought a new one)
  function shade(s) {
    if (s.shade?.map !== renderer.shadowMap) { s.shade?.dispose(); s.shade = sparingShadows(renderer); } s.shade.always = part(s, 'shadows') === 'always';
  }
  async function show(s, view) {
    if (s !== session || s.leaving) throw abortError();
    if (view === s.view) return;
    if (view === 'room' && !host.room) throw new Error('This address has no room.');
    if (view === 'stage') {
      const { scene, camera } = s.ctx.stage;
      if (s.view === 'room') await cover(s); else await s.hud.curtain(true, s.view ? undefined : 0);
      if (s !== session || s.leaving) throw abortError();
      host.loop('none');
      s.restore ||= saveRenderer();
      renderer.setRenderTarget(null); renderer.autoClear = true; tones(s, true);
      renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = true;
      s.view = 'stage'; s.scale = 1; s.quality.reset(); s.gpu ||= new GpuFrameTimer(renderer.getContext()); s.qualityFrom = performance.now() + 1500;
      sizeStage(s); s.hud.resized(); if (s.play !== s.entry) call(s, 'resize', window.innerWidth, window.innerHeight, { cut: true }); center(s, 0, true);
      // compile: false: a play whose own render draws other scenes, or the same in another way, builds its shaders itself. compile(): the scenes and cameras its first picture is made of, [scene, camera, the target it is drawn into]; a stage's own scene that is not among them follows while the start screen stands.
      const own = part(s, 'compile'), pairs = typeof own === 'function' ? own() : own === false || !scene.children.length ? [] : [[scene, camera]];
      const built = pairs.map(([what, eye, into = null]) => { renderer.setRenderTarget(into); try { return compileUntil(renderer, s.abort.signal, what, eye); } finally { renderer.setRenderTarget(null); } }); // (a picture on a screen in the scene, or in water, has shaders of its own: no film on it)
      await Promise.all(built); if (typeof own === 'function' && scene.children.length && !pairs.some(([what]) => what === scene)) s.later = [scene, camera];
      if (s !== session || s.leaving) throw abortError();
      s.made = 1; coming(s); draw(s, 0); // (its textures and shapes go to the graphics card behind the curtain)
      if (s.later) { void compileUntil(renderer, s.abort.signal, ...s.later).catch(() => {}); s.later = null; }
    } else {
      if (s.view === 'stage') { await s.hud.curtain(true); if (s !== session || s.leaving) throw abortError(); s.restore?.(); s.restore = null; s.shade?.dispose(); s.shade = null; host.room.changed?.({ shadows: true }); }
      s.view = 'room'; s.hud.resized();
    }
    s.last = null; if (!s.manual) host.loop(view === 'stage' ? 'play' : 'room', frame);
    void uncover(s);
  }

  /* ---------- one frame ---------- */
  // What a play gives, or what the chosen game of it gives in its place.
  const part = (s, name) => (s.mode && name in s.mode ? s.mode[name] : s.play === s.entry ? undefined : s.play?.[name]);
  const call = (s, name, ...given) => part(s, name)?.(...given);
  const free = (s) => !!part(s, 'free');
  // A play with an interface of its own (look: 'race') is told each state the moment it begins, after the frame's own: screen('start' | 'attract' | 'countdown' | 'running' | 'paused' | 'done', { ... }).
  // A skin (names.js) is told the same and a little more; it also hears 'loading' and 'failed' (hud.js).
  function screen(s, state, what = {}) {
    const all = { mode: s.mode?.value ?? null, ...what }, { skin } = s.hud, first = 'before' in all && all.before === null && !!all.fresh; if (state === 'done') all.first = first; call(s, 'screen', state, all); if (!skin) return; // (first: a first score, which beat nobody's)
    const best = first ? { fresh: false } : {}; skin.screen(state, { ...all, ...best, setting: settingOf(s), ...(state === 'start' ? { modes: s.hud.list(), choice: s.hud.choice(), line: part(s, 'line') ?? s.entry.line } : {}) });
  }
  const alone = (s) => free(s) && !(s.play.modes?.length > 1); // nothing to choose, to start or to win: it runs from the first moment, and P is the play's own

  // The line on the start screen while a game comes: half of it the files (ahead.js counts their bytes), half the making of the game, by its own count or by the steps of begin(). It never goes back.
  function coming(s) { if (s.phase !== 'loading' || !s.hud) return; const got = s.share?.() ?? s.made; s.shown = Math.max(s.shown, 0.5 * got + 0.5 * s.made); s.hud.progress(s.shown); }
  function tick(s, dt) {
    const { runner } = s, play = s.play !== s.entry && s.entered, flow = s.phase === 'paused' ? 0 : dt;
    s.time += flow; s.drawn = flow;
    advanceWalk(s, dt); s.hud.tick(dt); if (s.phase === 'loading') coming(s);
    if (play) {
      if (s.phase === 'running' || s.phase === 'countdown') s.hud.frame(dt);
      if (s.phase === 'countdown') countdown(s, dt);
      else if (s.phase === 'running' || s.phase === 'attract' || s.phase === 'done') {
        s.driver?.(dt); call(s, 'update', dt);
        if (runner) { runner.advance(dt, s.bot || ((state) => call(s, 'input', state))); if (runner.result && !s.result && s.phase !== 'done') finish(s, runner.result); }
        if (s.result && s.phase !== 'done' && (s.linger -= dt) <= 0) conclude(s);
      } else if (s.phase === 'start' && (s.untouched += dt) > UNTOUCHED_SECONDS && canShow(s)) attract(s);
    }
    if (!s.walk) for (const orbit of s.orbits) orbit.update(dt);
    if (s.view === 'stage') center(s, dt);
    if (play) {
      const events = [...(runner?.take() || []), ...s.told.splice(0)], state = runner?.state ?? s.play.state ?? null;
      for (const one of events) react(s, one);
      if (s.phase === 'running' || s.phase === 'attract') board(s, state, dt);
      if (s.phase === 'running' || s.phase === 'countdown') { const { heat, mood } = part(s, 'music') || {}; if (heat) s.music.heat(heat(state)); if (typeof mood === 'function') s.music.mood(mood(state)); } // (or the game calls ctx.music itself)
      call(s, 'draw', { view: runner?.view || null, state, events, dt: flow, real: dt, time: s.time, phase: s.phase });
    }
    s.input.endFrame(); s.hud.flush();
  }
  // The display: what display(state) returns, or the score. Ten times a second is as fast as it can be read.
  function board(s, state, dt) {
    if ((s.sinceShown += dt) < DISPLAY_SECONDS) return; s.sinceShown = 0;
    const own = part(s, 'display'), what = own ? own(state) : Number.isFinite(state?.score) ? { big: state.score } : null;
    s.hud.display.set(what || null);
  }
  // What an event of the rules does here: react is a table from its type (or kind) to the name of a sound or to
  // { sound, gain, rate, delay, flash, tone, seconds, hit }, or to a function (event) that returns one of these.
  function react(s, one) {
    if (s.phase !== 'running') return; // (the bot's own show is silent)
    const table = part(s, 'react'), entry = typeof table === 'function' ? table : table?.[one.type ?? one.kind]; let what = typeof entry === 'function' ? entry(one) : entry;
    if (!what) return; if (typeof what === 'string') what = { sound: what };
    if (what.sound) s.audio.cue(what.sound, what);
    if (what.flash) s.music.duck(), s.hud.flash(what.flash, { seconds: what.seconds, kind: what.tone ?? (what.sound === 'miss' ? 'miss' : what.sound === 'good' ? 'good' : '') });
    if (what.hit) s.hud.miss(what.hit === true ? undefined : what.hit);
  }
  // stage.centered = true: the camera's own middle stays on the middle of the free picture, softly, whatever the deck takes away. (For a camera that
  // moves with something. A still one is better framed with ctx.fit.)
  function center(s, dt, cut = false) {
    if (!s.stage) return; const { camera, centered } = s.stage;
    if (!centered) { if (s.offset) { s.offset = null; camera.clearViewOffset(); } return; }
    const { x, y, width, height } = s.hud.free(), to = [window.innerWidth / 2 - x - width / 2, window.innerHeight / 2 - y - height / 2], w = 8;
    if (cut || !s.offset || reduced()) { s.offset = to; s.drift = [0, 0]; }
    else s.offset = s.offset.map((at, i) => { const off = at - to[i], push = (s.drift[i] + w * off) * dt, less = Math.exp(-w * dt); s.drift[i] = (s.drift[i] - w * push) * less; const now = (off + push) * less; return Math.abs(now) < 0.3 && Math.abs(s.drift[i]) < 6 ? (s.drift[i] = 0, to[i]) : to[i] + now; }); // (it sets off and arrives without a jerk: the start screen's free part and the game's lie far apart)
    const { view } = camera; if (!view?.enabled || view.offsetX !== s.offset[0] || view.offsetY !== s.offset[1] || view.fullWidth !== window.innerWidth || view.fullHeight !== window.innerHeight) camera.setViewOffset(window.innerWidth, window.innerHeight, ...s.offset, window.innerWidth, window.innerHeight);
  }
  function draw(s, dt) {
    const { scene, camera } = s.ctx.stage;
    renderer.info.reset(); tones(s); shade(s);
    if (part(s, 'render')) call(s, 'render', { renderer, scene, camera, dt }); else renderer.render(scene, camera);
  }
  // now: the browser's frame time (ms). The room calls it before it draws itself; on a stage it draws too.
  function frame(now) {
    const s = session;
    if (!s || s.asleep || s.manual || s.broken) return;
    const gap = s.last === null ? 0 : now - s.last; s.last = now;
    const started = performance.now();
    try {
      tick(s, Math.min(MOST_SECONDS, gap / 1000));
      if (s.view === 'stage') {
        const gpu = s.gpu.poll(); s.gpu.begin();
        try { draw(s, s.drawn); } finally { s.gpu.end(); }
        const work = Math.max(performance.now() - started, gpu || 0);
        if (now > s.qualityFrom) { const scale = s.quality.sample({ now: performance.now(), moving: true, frameMs: work, frameBudgetMs: 1000 / 60 }); if (scale !== s.scale) { s.scale = scale; sizeStage(s); s.gpu.reset(); } }
      }
    } catch (error) { broke(s, error); return; }
    if (gap > 0 && s.phase !== 'loading') { const at = s.count++ % KEPT_FRAMES; s.gaps[at] = gap; s.works[at] = performance.now() - started; }
  }

  /* ---------- its course: start, countdown, running, paused, done ---------- */
  const STANDS = new Set(['start', 'attract', 'paused', 'done']);
  // One place for what every change of state means: who hears the keys, whether the play is heard, how much of the picture is free.
  function turn(s, phase) {
    s.phase = phase; s.untouched = 0;
    s.input.sleep(phase !== 'running' && phase !== 'countdown'); s.audio.hush(!['running', 'countdown', 'done'].includes(phase)); s.music.turn(phase);
    s.hud.quiet = phase === 'attract'; s.hud.pausable = !alone(s) && (phase === 'running' || phase === 'countdown');
  }
  // The free part of the picture has another size: the play frames its subject again. A play in the room without resize() gets the walk's end moved.
  function reframe(s, isCut = false) {
    if (!s.entered || s.leaving) return;
    const now = JSON.stringify(s.hud.spaces()); if (now === s.framed && !isCut) return; s.framed = now;
    if (part(s, 'resize')) call(s, 'resize', window.innerWidth, window.innerHeight, { cut: isCut || reduced() });
    else if (s.view === 'room' && s.exhibit && s.autoWalk && (isCut || !s.orbits.size)) { s.approach = approach(s); void walk(s, cameraAt(s.approach, host.room.camera), isCut ? { cut: true } : {}); }
  }
  // the rows of things to choose at the start: `setting` is one, or a list of them (then their values are read as { name: value })
  const rowsOf = (spec) => [spec].flat().filter(Boolean), valueOf = (s, spec) => s.set[spec.name] ?? spec.value ?? spec.options[0].value;
  const valuesOf = (s, mode = s.mode) => Object.fromEntries(rowsOf(mode && 'setting' in mode ? mode.setting : s.play?.setting).map((spec) => [spec.name, valueOf(s, spec)]));
  const settingOf = (s) => { const spec = part(s, 'setting'); return !spec ? null : Array.isArray(spec) ? valuesOf(s) : valueOf(s, spec); };
  const optionsOf = (s) => { const options = part(s, 'options'), own = (typeof options === 'function' ? options(s.mode?.value) : options) || {}; return { ...own, ...valuesOf(s) }; };
  // the same rows for the page; in a list (`kind: 'list'`) each thing with the best it has, where the mode keeps one for each
  const paintRows = (s) => s.hud.setting(rowsOf(part(s, 'setting')).map((spec) => ({ ...spec, value: valueOf(s, spec), options: spec.options.map((one) => (spec.face && (s.mode ?? s.play)?.record ? { ...one, best: bestOf(s, s.mode?.value, { [spec.name]: one.value }) } : one)) })));
  function makeRunner(s) { const core = part(s, 'core'); s.runner = core ? createRunner({ core, seed: s.seed, options: optionsOf(s), view: part(s, 'view'), angles: part(s, 'angles'), runOn: part(s, 'runOn') }) : null; s.used = false; }
  // Everything back to the beginning. Another seed only if this one was played or shown: what stood behind the start screen is what one gets.
  function fresh(s) {
    if (s.used && !s.fixed) s.seed = (Math.random() * 0x7fffffff) | 0;
    s.input.release(); s.told.length = 0; s.result = null; s.used = false; s.sinceShown = 1; s.hud.fresh();
    s.runner?.reset({ seed: s.seed, options: optionsOf(s) }); drive(s, s.skill); call(s, 'again'); unpress(s);
  }
  const unpress = (s) => { for (const control of s.hud.controls.values()) control.forget?.(); };
  function toStart(s, { focus = true } = {}) { if (s.used) fresh(s); if ((s.mode ?? s.play)?.record) paintRows(s); turn(s, 'start'); s.hud.start({ best: free(s) ? null : bestOf(s), focus }); screen(s, 'start', { best: free(s) ? null : bestOf(s), focus }); reframe(s); }
  const canShow = (s) => !reduced() && part(s, 'attract') !== false && !!(part(s, 'core')?.bot || part(s, 'bot')) && s.skill === null;
  function attract(s) {
    const { skill = 0.85, words = 'Autopilot playing' } = part(s, 'demo') || {};
    fresh(s); drive(s, skill); s.used = true; turn(s, 'attract'); s.hud.attract(words); screen(s, 'attract', { words }); reframe(s);
  }
  const untouch = (s) => { if (s.phase === 'attract') toStart(s); else s.untouched = 0; };
  // the large button: the press is heard and seen at once, the picture changes while the bands of colour cover it
  function launch(s) {
    if (s !== session || s.leaving || s.busy || s.sweeping || !['start', 'attract', 'paused', 'done'].includes(s.phase)) return;
    s.audio.wake(); s.audio.machine.cue('clunk'); s.untouched = 0; s.sweeping = true;
    s.hud.sweep(s.phase === 'start' || s.phase === 'attract' ? 'start' : 'again', () => { if (!s.sweeping) return; s.sweeping = false; if (!s.broken) go(s, { heard: true }); });
  }
  // from the start screen, the result or a pause ("Start again")
  function go(s, { countdown: lamps = true, heard = false } = {}) {
    if (s !== session || s.leaving || s.busy || !['start', 'attract', 'paused', 'done', 'running', 'countdown'].includes(s.phase)) return;
    s.sweeping = false; fresh(s); s.audio.wake(); if (!heard) s.audio.machine.cue('clunk'); s.opening = true; lead(s, lamps);
  }
  function lead(s, lamps) {
    if (!lamps || free(s) || part(s, 'countdown') === false) { run(s); return; }
    turn(s, 'countdown'); s.lamp = 4; s.left = 3 * LAMP_SECONDS; countdown(s, 0); board(s, s.runner?.state ?? s.play.state ?? null, 1); reframe(s); // (what will stand on the display stands there while they count)
  }
  function countdown(s, dt) {
    s.left -= dt; if (s.left <= 1e-9) { s.audio.machine.cue('go'); run(s); return; }
    const lamp = Math.ceil(s.left / LAMP_SECONDS - 1e-9); if (lamp !== s.lamp) { s.lamp = lamp; s.hud.countdown(lamp); screen(s, 'countdown', { lamp }); s.audio.machine.cue('bell'); if (s.opening) s.music.top(s.left); }
  }
  function run(s) { unpress(s); s.opening = false; turn(s, 'running'); s.used = true; s.sinceShown = 1; s.hud.playing({ word: true }); screen(s, 'running'); reframe(s); }
  function pause(s) { if (s !== session || !['running', 'countdown'].includes(s.phase) || alone(s) || s.result) return; s.input.release(); turn(s, 'paused'); const state = s.runner?.state ?? s.play.state ?? null, facts = call(s, 'facts', state); s.hud.paused({ facts, score: free(s) ? null : state?.score, best: free(s) ? null : bestOf(s) }); screen(s, 'paused', facts ? { facts } : {}); reframe(s); }
  function resume(s, options = {}) { if (s === session && s.phase === 'paused') { s.audio.wake(); lead(s, options.countdown !== false); } }
  // The result is in. The picture stays a moment (linger), so that one sees what ended it.
  function finish(s, result) {
    if (s !== session || !['running', 'attract'].includes(s.phase) || s.result) return;
    const long = part(s, 'linger'); s.result = result; s.linger = (typeof long === 'function' ? long(s.runner?.state ?? s.play.state ?? null, result) : long) ?? LINGER_SECONDS; if (s.phase === 'attract') s.linger += 1.4; else s.music.prepare(wonBy(s, result));
  }
  const scoreOf = (s) => { const named = MUSIC[s.key]; return { ...(typeof named === 'string' ? { set: named } : named), ...part(s, 'music') }; }; // (what names.js says of its music, and the game itself)
  const wonBy = (s, result) => part(s, 'music')?.won?.(result) ?? result.ok !== false; // (which of the two endings)
  function conclude(s) {
    if (s.phase === 'attract') { fresh(s); drive(s, (part(s, 'demo') || {}).skill ?? 0.85); s.used = true; return; }
    const { result } = s, raw = result.score ?? s.runner?.state?.score, score = free(s) || !Number.isFinite(raw) ? null : Math.round(raw), kept = score === null ? null : bestOf(s), whole = result.finished ?? result.ok !== false, better = whole && score !== null && score > 0 && (kept === null || score > kept), before = whole || kept === null || score <= kept ? kept : null;
    // (a run by the bot, for a test or a film, is shown like any other, but it is nobody's best; nor is a run that was not carried through)
    if (better && s.skill === null) keepBest(s, score);
    turn(s, 'done');
    const words = call(s, 'outcome', result, { score, best: before, fresh: better }) ?? (result.ok === false ? 'Not this time.' : 'Done.');
    if (words.offer) { const { label, run: first, set } = words.offer; words.offer = { label, run: () => { if (s === session && s.phase === 'done') { if (set) { Object.assign(s.set, set); paintRows(s); } first?.(); again(s); } } }; } // (set: other values for the rows of the start screen)
    s.hud.result({ ...(typeof words === 'string' ? { text: words } : words), score, before, fresh: better }); screen(s, 'done', { result, words, score, before, fresh: better }); s.audio.machine.cue(better && before !== null ? 'best' : 'end'); s.music.end(wonBy(s, result)); reframe(s); // (a first score is a score, not a best that was beaten)
  }
  const again = (s) => go(s);
  // Another game of the same play: its own rules, words and best. It stands at its own start screen.
  async function choose(s, value, { quiet = false } = {}) {
    const next = s.play.modes?.find((one) => one.value === value), before = s.mode?.value ?? null;
    if (s !== session || s.leaving || s.busy || !next || next === s.mode) return false;
    s.mode = next; s.wish = next === s.play.modes[0] ? null : value; s.hud.mode(value); s.hud.figure(part(s, 'figure')); s.hud.line(part(s, 'line') ?? s.entry.line);
    s.music.use(scoreOf(s)); if (quiet) return true;
    if (history.state?.studioPlay === s.key) try { history.replaceState(history.state, '', address(s.key, s.wish)); } catch {}
    s.busy = true; s.hud.busy(true); s.input.release(); s.hud.fresh(); s.result = null; drive(s, null);
    try {
      await s.play.mode?.(value, before);
      await show(s, next.place ?? s.entry.kind);
      if (s !== session || s.leaving) return false;
      paintRows(s); makeRunner(s); drive(s, s.skill); call(s, 'again'); s.busy = false; s.hud.busy(false); toStart(s, { focus: false }); return true;
    } catch (error) { s.busy = false; broke(s, error); return false; }
  }
  // The second row of keys: the same game, begun anew with another setting (one of its options). It is remembered until the play is left.
  function adjust(s, value, name) {
    const spec = rowsOf(part(s, 'setting')).find((one) => (name === undefined || one.name === name) && one.options.some((o) => o.value === value)); if (s !== session || s.leaving || s.busy || !spec || value === valueOf(s, spec)) return false;
    s.set[spec.name] = value; paintRows(s); s.input.release(); s.hud.fresh(); s.result = null; drive(s, null); makeRunner(s); drive(s, s.skill); call(s, 'again'); toStart(s, { focus: false }); return true;
  }
  function drive(s, skill) {
    s.bot = s.driver = null;
    if (skill === null || skill === undefined) return;
    const core = part(s, 'core'), own = part(s, 'bot');
    if (typeof skill === 'function') s.bot = skill;
    else if (core?.bot) s.bot = core.bot(skill, optionsOf(s));
    else if (own) s.driver = own(skill);
    else throw new Error('This play has no bot.');
  }
  function useBot(s, skill) { s.skill = skill ?? null; if (s.phase !== 'attract') drive(s, s.skill); }
  function broke(s, error) {
    if (s !== session || s.leaving || error?.name === 'AbortError') return;
    console.error(`[play] ${s.key}`, error);
    s.broken = true; s.sweeping = false; s.phase = 'failed'; s.error = error; host.loop(s.view === 'stage' ? 'none' : 'room', frame); s.input.sleep(true); s.audio.hush(true); s.music.turn('failed'); s.hud.pausable = false; s.hud.curtain(false, 0); void s.hud.fail();
  }

  async function begin(s) {
    const { hud, play: entry } = s;
    s.input.sleep(true); s.audio.hush(true); hud.line(entry.line); hud.loading();
    try {
      const module = await fetchPlay(entry);
      if (s !== session || s.leaving) throw abortError();
      s.ctx = contextFor(s); s.made = Math.max(s.made, 0.08); coming(s);
      const made = await module.create(s.ctx); s.made = Math.max(s.made, 0.75); coming(s);
      if (s !== session || s.leaving) { made?.leave?.(); made?.dispose?.(); throw abortError(); }
      s.play = made || {}; const { modes } = s.play;
      hud.figure(part(s, 'figure'));
      if (modes?.length) { await choose(s, (modes.find((one) => one.value === s.wish) || modes[0]).value, { quiet: true }); if (s.play.mode) await s.play.mode(s.mode.value, null); hud.modes(modes, s.mode.value); }
      paintRows(s); s.music.use(scoreOf(s));
      if (s !== session || s.leaving) throw abortError();
      makeRunner(s);
      if ((s.mode?.place ?? entry.kind) === 'stage') await show(s, 'stage');
      else if (s.exhibit) { s.approach = approach(s); if (s.autoWalk) await walk(s, cameraAt(s.approach, host.room.camera)); }
      if (s !== session || s.leaving) throw abortError();
      s.entered = true; s.time = 0; s.framed = JSON.stringify(hud.spaces());
      await s.play.enter?.();
      if (s !== session || s.leaving) throw abortError();
      drive(s, s.skill); call(s, 'again');
      if (alone(s)) run(s); else toStart(s);
      return true;
    } catch (error) {
      if (s !== session || s.leaving || error?.name === 'AbortError') return false;
      broke(s, error); return false;
    }
  }
  // Where the walk ends: from the middle of the room toward the exhibit, as its panel always was approached, the exhibit in the free part of the picture.
  function approach(s) {
    const { box } = s.exhibit, center = box.getCenter(new THREE.Vector3()), { yaw = null, pitch = 10, fill = 0.8 } = s.entry.approach || {};
    const { camera } = host.room, own = Math.atan2(-center.x, 0.35 - center.z) * 180 / Math.PI;
    return fitView({ box, yaw: yaw ?? own, pitch, fill, fov: camera.fov, width: window.innerWidth, height: window.innerHeight, rects: s.hud.spaces(), least: 0.36 });
  }

  async function open(play, { context = null, seed, mode = null, direct = false, history: way = direct ? 'direct' : 'push', walk: autoWalk = true, share = null } = {}) {
    if (session) await close({ history: 'replace', quick: true });
    if (ending) await ending;
    const s = session = { key: play.key, entry: play, play, phase: 'loading', view: null, abort: new AbortController(), owned: new Set(), added: new Set(), kept: new Set(), hidden: new Map(), orbits: new Set(), moving: null,
      runner: null, stage: null, ctx: null, exhibit: null, approach: null, walk: null, look: null, restore: null, pose: null, time: 0, last: null, count: 0, gaps: new Float32Array(KEPT_FRAMES), works: new Float32Array(KEPT_FRAMES),
      seed: seed ?? nextOptions.seed ?? ((Math.random() * 0x7fffffff) | 0), fixed: seed !== undefined || nextOptions.seed !== undefined, skill: nextOptions.skill ?? null, bot: null, driver: null, manual: false, asleep: document.hidden, leaving: false,
      mode: null, wish: mode ?? (way === 'push' ? null : new URLSearchParams(location.search).get('mode')), busy: false, used: false, untouched: 0, linger: 0, left: 0, lamp: 0, sinceShown: 1, told: [], set: {}, offset: null, drift: [0, 0], framed: '', entered: false, broken: false, sweeping: false, opening: false, act: null,
      scale: 1, share, early: take(play.key), made: 0, shown: 0, later: null, quality: new AdaptiveQuality(), gpu: null, qualityFrom: 0, result: null, error: null, autoWalk, before: counts() };
    if (way !== 'kept') remember(s, way === 'direct'); else s.pushed = true;
    host.enter?.(play);
    const { room } = host;
    if (room) {
      s.pose = { position: room.camera.position.clone(), quaternion: room.camera.quaternion.clone(), target: room.controls?.target.clone(), enabled: room.controls?.enabled };
      s.look = s.pose.target?.clone() || null;
      if (room.controls) room.controls.enabled = false;
      const from = room.exhibit?.(play.exhibit || play.prop); if (from) s.exhibit = { root: from.root, model: from.model, box: from.box.clone() };
      s.view = 'room';
    }
    fetchPlay(play).catch(() => {}); // (on its way already; begin waits for it and says so if it does not come)
    let look = null; try { [look] = await Promise.all([loadLook(play), loadSheet()]); } catch (error) { console.error('[play] the interface', error); }
    if (s !== session || s.leaving) { context?.close?.().catch(() => {}); return false; }
    const about = play.sound === 'on', follows = !about || !!host.sound?.chosen?.(); // (a game about sound has its own switch only while the visitor has not chosen for all)
    s.audio = createAudio({ context, on: !!context, onChange: (on) => { if (follows) host.sound?.set?.(on); } });
    s.music = createMusic({ audio: s.audio }); s.audio.listen((word) => s.music.cue(word));
    s.act = { start: () => launch(s), resume: () => resume(s), pause: () => pause(s), menu: () => { if (s === session && !s.busy && (s.phase === 'paused' || s.phase === 'done')) toStart(s); }, mode: (value) => choose(s, value), setting: (value, name) => adjust(s, value, name), sound: (on) => s.audio.set(on), music: (on) => s.music.set(on), project: () => openProject(s), back: () => close(), retry: () => retry(s) };
    const hud = await createHud({ parent: host.root || document.body, title: play.title, line: play.line, look, sound: () => s.audio.on, music: () => (s.music.has ? s.music.on : null), about, reduced, cue: (name, options) => s.audio.machine.cue(name, options), best: (mode) => bestOf(s, mode), act: s.act });
    if (s !== session || s.leaving) { hud.dispose(); s.music.dispose(); s.audio.dispose(); return false; }
    s.hud = hud;
    s.input = createInput({ surface: s.hud.surface, root: s.hud.root, onEscape: () => { const { phase } = s; pause(s); if (s.phase === phase) void close(); }, onTouch: () => untouch(s),
      onKey(code) {
        if (s.phase === 'attract' && code !== 'Enter' && code !== 'Space') { untouch(s); return true; }
        if ((code === 'Enter' || code === 'Space') && (STANDS.has(s.phase) || s.phase === 'failed')) { if (s.phase === 'failed' || !call(s, 'press', s.phase)) s.hud.press(); return true; }
        if (code !== 'KeyP' || alone(s) || !['running', 'countdown', 'paused'].includes(s.phase)) return false;
        if (s.phase === 'paused') resume(s); else pause(s); return true;
      } });
    s.hud.listen(s.input);
    // The first press on anything wakes the sound where the browser kept it asleep (a direct address).
    s.wake = (event) => { s.untouched = 0; s.audio.wake(); if (event.type === 'pointerdown') delete s.hud.root.dataset.tabbed; else if (event.code === 'Tab') s.hud.root.dataset.tabbed = ''; };
    for (const type of ['pointerdown', 'pointerup', 'keydown']) window.addEventListener(type, s.wake, { capture: true });
    if (room) { host.loop('room', frame); if (s.exhibit && autoWalk) { s.approach = approach(s); void walk(s, cameraAt(s.approach, room.camera)); } } else void s.hud.curtain(true, 0);
    return begin(s);
  }
  function retry(s) {
    if (s !== session || s.leaving) return;
    clear(s); s.abort = new AbortController(); s.broken = false; s.phase = 'loading'; s.play = s.entry; s.entered = false; s.error = null; s.result = null; s.mode = null; s.busy = s.used = s.sweeping = false; s.told.length = 0;
    void begin(s);
  }
  async function openProject(s) {
    const { project } = s.entry;
    await close({ quick: true }); // (off the play's own entry first: Back from the project's page then leads to the room, once)
    host.openProject?.(project);
  }

  // Takes away what the play made, so that a next one (or another try) starts from nothing.
  function clear(s) {
    s.abort.abort(); s.early?.dispose?.(); s.early = null;
    const { play } = s;
    if (play !== s.entry) for (const step of ['leave', 'dispose']) try { play[step]?.(); } catch (error) { console.error(`[play] ${s.key} ${step}`, error); }
    for (const orbit of s.orbits) orbit.dispose(); s.orbits.clear();
    if (!s.leaving) s.hud?.clear(); else for (const control of [...(s.hud?.controls.values() || [])]) control.remove();
    const things = new Set(), stays = new Set();
    for (const object of s.added) { object.removeFromParent(); gather(object, things); }
    for (const [object, visible] of s.hidden) object.visible = visible;
    for (const thing of s.owned) if (thing.isObject3D) { if (!s.kept.has(thing)) { let kept = false; for (let p = thing; p; p = p.parent) kept ||= s.kept.has(p); if (kept) continue; thing.removeFromParent(); gather(thing, things); } } else things.add(thing);
    if (s.stage) { gather(stageScene, things); stageScene.clear(); stageScene.background = stageScene.environment = stageScene.fog = null; stageScene.environmentIntensity = stageScene.backgroundIntensity = 1; stageScene.overrideMaterial = null; stageScene.onBeforeRender = stageScene.onAfterRender = () => {}; stageCamera.clearViewOffset(); s.offset = null; }
    if (host.room) gather(host.room.scene, stays); // (what the room, or a thing left in it, still wears)
    for (const thing of things) if (!stays.has(thing)) thing.dispose?.();
    s.added.clear(); s.owned.clear(); s.hidden.clear(); s.stage = null; s.runner = null; s.bot = s.driver = null;
    if (host.room) { if (s.moving) host.room.moving?.([]); host.room.changed?.({ geometry: true, shadows: true }); }
    s.moving = null;
  }

  function close({ history: way = 'back', quick = false } = {}) {
    const s = session;
    if (!s) return Promise.resolve();
    if (s.leaving) return s.left;
    s.leaving = true; s.phase = 'leaving'; s.music?.leave(); s.walk?.resolve(false); s.walk = null;
    const stepped = forget(s, way);
    s.left = (async () => {
      const { hud, input, audio } = s, staged = s.view === 'stage', soft = !quick && !document.hidden;
      input?.mute(true); if (hud) hud.root.dataset.leaving = '';
      if (staged && soft) await cover(s, () => draw(s, 0));
      host.loop('none');
      clear(s);
      s.restore?.(); s.shade?.dispose(); s.shade = null; s.gpu?.dispose(); s.music?.dispose(); audio?.dispose();
      const { room } = host;
      if (room) {
        const back = () => { room.camera.position.copy(s.pose.position); room.camera.quaternion.copy(s.pose.quaternion); if (s.pose.target) room.controls.target.copy(s.pose.target); room.camera.updateMatrixWorld(); };
        s.view = 'room';
        if (soft && !staged && !s.manual && s.pose.target) { s.last = null; s.broken = false; host.loop('room', frame); await walk(s, { position: s.pose.position, target: s.pose.target }); }
        back(); if (room.controls) room.controls.enabled = s.pose.enabled;
      }
      input?.dispose(); if (s.wake) for (const type of ['pointerdown', 'pointerup', 'keydown']) window.removeEventListener(type, s.wake, { capture: true });
      await stepped;
      lastMemory = { before: s.before, after: counts() }; lastMemory.same = ['geometries', 'textures', 'programs'].every((name) => lastMemory.after[name] <= lastMemory.before[name]);
      session = null;
      if (room) host.loop('room', null);
      host.leave?.(s.entry);
      if (staged && soft && hud) await uncover(s);
      hud?.dispose();
    })().finally(() => { ending = null; });
    return ending = s.left;
  }

  /* ---------- the page around it ---------- */
  function onVisible() {
    const s = session; if (!s || !s.hud) return;
    s.asleep = document.hidden; s.last = null; s.input.release(); s.audio.pause(document.hidden);
    if (document.hidden && !s.manual) { if (s.phase === 'attract') toStart(s, { focus: false }); else pause(s); } // (Continue counts down again: nobody comes back into the middle of a corner)
    if (!document.hidden) { s.gpu?.reset(); s.quality.reset(); s.qualityFrom = performance.now() + 1500; }
  }
  function onResize() {
    const s = session; if (!s?.hud || s.leaving) return;
    s.hud.resized(); if (s.view === 'stage') sizeStage(s);
    if (s.entered) reframe(s, true); else if (s.view === 'room' && s.exhibit && s.autoWalk) { s.approach = approach(s); walk(s, cameraAt(s.approach, host.room.camera), { cut: true }); }
    if (s.view === 'stage' && s.asleep) draw(s, 0);
  }
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('resize', onResize);
  canvas.addEventListener('webglcontextlost', () => { if (session?.hud) broke(session, new Error('The graphics context was lost.')); });

  /* ---------- for tests and films: window.__exp.play ---------- */
  const rank = (values, share) => values.length ? +values[Math.min(values.length - 1, Math.floor(values.length * share))].toFixed(2) : null;
  const hooks = {
    get key() { return session?.key || null; }, get phase() { return session?.phase || 'idle'; }, get view() { return session?.view || null; },
    get state() { const s = session; return s?.runner?.state ?? (s?.play !== s?.entry ? s?.play?.state : null) ?? null; },
    get result() { return session?.result || null; }, get error() { return session?.error || null; }, get seed() { return session?.seed ?? null; }, get context() { return session?.ctx || null; }, get memory() { return lastMemory; },
    open: (key, options) => { const play = plays.find((one) => one.key === key); return play ? open(play, options) : Promise.resolve(false); }, close: (options) => close(options), 
    // start screen, countdown, pause and result without a finger: start() and resume() skip the lamps unless { countdown: true }
    again: (options) => hooks.start(options), start: ({ countdown: lamps = false } = {}) => session && go(session, { countdown: lamps }), pause: () => session && pause(session), resume: ({ countdown: lamps = false } = {}) => session && resume(session, { countdown: lamps }),
    attract: () => session?.phase === 'start' && attract(session), mode: (value) => (session ? choose(session, value) : Promise.resolve(false)), setting: (value, name) => (session && value !== undefined && adjust(session, value, name), session ? settingOf(session) : null), modes: () => (session?.play !== session?.entry && session?.play.modes || []).map((one) => one.value),
    get playing() { return session?.mode?.value ?? null; }, get display() { return session?.hud?.display.what || null; }, get spaces() { return session?.hud?.spaces() || []; },
    // nothing of the interface moves and the picture stands where it should
    get settled() { const s = session; return !s?.hud || (s.hud.still && !s.sweeping && !s.walk); },
    // the best score of the game that is on; with a value (or null) it is set, for this visit only
    best(value) { if (session && value !== undefined) { keepBest(session, value, false); if (session.phase === 'start') toStart(session, { focus: false }); } return session ? bestOf(session) : null; },
    // a skill from 0 to 1, a function (state) => input, or null for the visitor. Kept for the next open too, with a seed: prepare({ seed, skill }).
    bot(skill) { if (session?.play && session.play !== session.entry) useBot(session, skill); else nextOptions = { ...nextOptions, skill }; },
    prepare(options = {}) { nextOptions = options; },
    controls: () => [...(session?.hud?.controls.keys() || [])], control: (name) => session?.hud?.controls.get(name) || null,
    // time by hand: manual(true), then step(seconds) runs that much of it in frames of 1/rate and draws the last one
    manual(on = true) { const s = session; if (!s) return; s.manual = on; s.last = null; if (on && s.phase !== 'loading') void s.hud.curtain(false, 0); /* (no half-lifted dark in a picture) */ host.loop(on ? 'none' : s.view === 'stage' ? 'play' : 'room', frame); },
    step(seconds = 1 / 60, { rate = 60, draw: paint = true } = {}) {
      const s = session; if (!s || !s.manual) throw new Error('manual(true) first.');
      const n = Math.max(1, Math.round(seconds * rate));
      for (let i = 0; i < n; i++) tick(s, 1 / rate);
      if (paint) { if (s.view === 'stage') draw(s, 1 / rate); else host.draw?.(performance.now()); }
      return hooks.state;
    },
    // frame gaps and the work in them, milliseconds, since the last resetFrames()
    frames() {
      const s = session, n = Math.min(s?.count || 0, KEPT_FRAMES); if (!n) return { count: 0 };
      const gaps = [...s.gaps.subarray(0, n)].sort((a, b) => a - b), works = [...s.works.subarray(0, n)].sort((a, b) => a - b);
      return { count: s.count, p50: rank(gaps, 0.5), p95: rank(gaps, 0.95), p99: rank(gaps, 0.99), max: rank(gaps, 1), over20: gaps.filter((g) => g > 20).length, over34: gaps.filter((g) => g > 34).length, work: { p50: rank(works, 0.5), p95: rank(works, 0.95), max: rank(works, 1) }, scale: s.scale };
    },
    resetFrames() { if (session) session.count = 0; },
    // the same moment drawn once more (shadows: true: with the shadows' picture drawn anew); how often that picture was drawn and how often kept
    redraw({ shadows = false } = {}) { const s = session; if (s?.view !== 'stage') return; if (shadows) s.shade?.moved(); draw(s, 0); }, get shadows() { return session?.shade ? { ...session.shade.told } : null; },
  };
  return { open, close, hooks, get key() { return session?.key || null; }, get phase() { return session?.phase || 'idle'; } };
}
