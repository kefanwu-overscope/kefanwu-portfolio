// Project Arcade, the page (experience.html): the hall one walks through (play/20270203/hall), the walking (play/20270203/walk), the games (play/20270203/shell.js),
// the project pages (studio-navigation.js), the résumé, the sound switch and the way back. How it works: tools/studio-play-20270119/arcade.md.
//
// First comes only what the first picture needs. Everything else is fetched while the visitor looks at it (`rest`).
import * as THREE from 'three';
import { createHall } from './play/20270203/hall/hall-scene.js';
import { createWalk } from './play/20270203/walk/walk.js';
import { readHall } from './play/20270203/walk/walk-hall.js';
import { namesOf, offersOf, placeOfGame, placeOfProject } from './play/20270203/walk/walk-places.js';
import { createPlayGate, findPlay, readyPlays } from './play/20270203/shell.js?v=play-20270203';

const LAYOUT = 'tools/studio-play-20270119/hall/layout.json', HALL = 'assets/play/20270203/hall/'; // (experience.html fetches both files ahead under these names)
const RETURN = 'kw-studio-project-return', SOUND = 'kw_snd', LOST = 'kw-arcade-lost';
const $ = (selector) => document.querySelector(selector), html = document.documentElement, canvas = $('#exp-canvas'), loader = $('.arcade-loader'), bar = $('.arcade-bar'), note = $('.arcade-note');
const stillness = matchMedia('(prefers-reduced-motion: reduce)'), reduced = () => stillness.matches, coarse = matchMedia('(pointer: coarse)').matches;
const json = async (url) => { const answer = await fetch(url); if (!answer.ok) throw new Error(`${url}: ${answer.status}`); return answer.json(); };
const el = (tag, name, text = '') => { const node = document.createElement(tag); node.className = name; node.textContent = text; return node; };

/* ---------- the address ---------- */
// ?play=<game> opens the game with its machine behind it, ?project=<key> the project's page over the hall. #<key> is an old shared link to the project's own page.
// ?return=project is the way back from there, to the place where one stood.
const asked = (() => {
  const url = new URL(location.href), read = (name) => url.searchParams.get(name), play = findPlay(read('play')), project = read('project'), seed = read('seed');
  return { play, project, mode: read('mode'), seed: seed && Number.isFinite(Number(seed)) ? Number(seed) : undefined, back: read('return') === 'project', kept: !!play && history.state?.studioPlay === play.key }; // kept: the page was reloaded inside a game, whose entry it made itself
})();
const listed = Object.fromEntries([...document.querySelectorAll('.arcade-plain li')].map((li) => [new URL(li.querySelector('a').href).searchParams.get('project'), { title: li.querySelector('a').textContent, kicker: li.querySelector('small')?.textContent || '' }]));
function oldLink() {
  if (document.body.classList.contains('studio-project-open')) return false;
  let key = ''; try { key = decodeURIComponent(location.hash.slice(1)); } catch {}
  if (/^(formlabs|ansysCfd)$/.test(asked.project || key)) { location.replace('index.html#work'); return true; } // two projects that are no longer on the site
  if (!Object.hasOwn(listed, key)) return false;
  location.replace(`project-3d.html#${encodeURIComponent(key)}`); return true;
}
addEventListener('hashchange', oldLink);
// Where one stood: kept for one return in this tab.
function stood() {
  let saved = null; try { saved = JSON.parse(sessionStorage.getItem(RETURN)); sessionStorage.removeItem(RETURN); } catch {}
  const wanted = asked.back || performance.getEntriesByType('navigation')[0]?.type === 'back_forward'; return wanted && saved?.hall && ['x', 'y', 'yaw', 'pitch'].every((name) => Number.isFinite(saved[name])) ? saved : null;
}
function remember() { try { sessionStorage.setItem(RETURN, JSON.stringify({ hall: 1, ...walk.saved() })); } catch {} }

/* ---------- the start ---------- */
let renderer, camera, hall, walk, gate = null, pages = null, reader = null, reading = false, failed = false;
function fail(error) { if (failed) return; failed = true; console.error('[arcade]', error); try { renderer?.setAnimationLoop(null); } catch {} html.dataset.state = 'failed'; $('#arcade-plain-title').focus(); }
// How much of the first picture has come. A guess from its usual size, so it says no number.
function progress() {
  // The style sheet moves the line by itself until this script runs (on a slow line the script is a third of the way); from there it only goes on.
  const line = $('.arcade-bar-line i'), usual = coarse ? 1.85e6 : 2.7e6, begun = new DOMMatrixReadOnly(getComputedStyle(line).transform).a || 0; let got = 0; const more = (list) => { for (const one of list.getEntries()) got += one.encodedBodySize || 0; line.style.transform = `scaleX(${Math.max(begun, Math.min(0.94, got / usual))})`; }; line.style.transform = `scaleX(${begun})`; line.style.animation = 'none';
  try { const watch = new PerformanceObserver(more); watch.observe({ type: 'resource', buffered: true }); return () => { watch.disconnect(); line.style.transform = 'none'; }; } catch { return () => {}; }
}
async function start() {
  if (oldLink()) return; const done = progress();
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); renderer.setClearColor(0x0d1014, 1); renderer.debug.checkShaderErrors = false; camera = new THREE.PerspectiveCamera(46, 1, 0.06, 60);
  canvas.addEventListener('webglcontextlost', () => { lost = true; arm(); if (!gate?.active) say('The picture was lost. It is coming back.'); setTimeout(() => lost && again(), 8000); }); canvas.addEventListener('webglcontextrestored', () => { lost = false; again(); });
  const [layout, manifest] = await Promise.all([json(LAYOUT), json(`${HALL}manifest.json`)]), floor = readHall(layout, { names: namesOf({ projects: listed }) });
  const at = stood(), place = at ? null : asked.play ? placeOfGame(floor, asked.play.key) : Object.hasOwn(listed, asked.project || '') ? placeOfProject(floor, asked.project) : null;
  walk = createWalk({ hall: floor, camera, surface: canvas, at: at || door(layout), reduced, offers: offersOf(), onOpen: open, onAim: (place, why) => gate?.aim(place?.game && findPlay(place.game)?.ready ? place.game : null, why), hints: !at }); walk.resize(innerWidth, innerHeight);
  if (place) { void walk.go(place.id, { cut: true, view: !asked.play?.ready }); walk.update(0); } walk.hold('loading');
  hall = await createHall({ renderer, camera, base: HALL, manifest, phone: coarse, onLevel: (level) => { html.dataset.level = level; } }); size(); await hall.first;
  if (!performance.getEntriesByName('hall-first').length || !hall.scene.getObjectByName('room')) throw new Error('The hall did not come.');
  done(); if (html.dataset.enter !== undefined) { html.dataset.state = 'entrance'; $('.arcade-word').textContent = ''; void rest(); await entered(); canvas.focus({ preventScroll: true }); } html.dataset.state = 'ready'; loader.classList.add('is-done'); setTimeout(() => loader.remove(), reduced() ? 0 : 500); bar.hidden = false; const direct = asked.play?.ready || (place && asked.project); if (!direct) { walk.free('loading'); tune(); } arm(); performance.mark('arcade-ready');
  hall.enliven(reduced() ? 0 : 12); gateway(); const rests = rest(); if (!asked.play?.ready) await rests; if (direct) { // (a game asked for by the address does not wait for the project pages)
     walk.free('loading'); if (asked.play) void play(asked.play.key, { mode: asked.mode, seed: asked.seed, history: asked.kept ? 'kept' : 'push' }); else openProject(asked.project); }
}
// The approved view, just inside the door; an upright window has its own.
function door(layout) { const { position: [x, y, z], target } = layout.cameras[innerWidth < innerHeight ? 'phone' : 'wide'], [dx, dy] = [target[0] - x, target[1] - y]; return { x, y, yaw: Math.atan2(-dx, dy), pitch: Math.atan2(target[2] - z, Math.hypot(dx, dy)) }; }
// The graphics card dropped the picture: the page starts again where one stood. A second time within a minute it is better to stop.
function again() {
  if (failed) return; let last = 0; try { last = Number(sessionStorage.getItem(LOST)); sessionStorage.setItem(LOST, String(Date.now())); } catch {} if (Date.now() - last < 60000) { fail(new Error('The graphics context was lost twice.')); return; }
  remember(); location.replace('experience.html?return=project');
}

/* ---------- once a frame ---------- */
// Who has the frames: 'room' the hall, `also` a game that is still being fetched or stands in the hall; 'play' a game on its own stage; 'none' nobody.
let owner = 'room', also = null, covered = false, lost = false, last = null, sized = true;
function arm() { last = null; renderer.setAnimationLoop(owner === 'none' || covered || lost || failed ? null : frame); }
function frame(now) {
  if (owner === 'play') { also?.(now); return; }
  const gap = last === null ? 0 : now - last; last = now; also?.(now); walk.update(Math.min(0.25, gap / 1000)); if (hall.frame(Math.min(0.25, gap / 1000))) slow(now, gap); ground?.update(Math.min(0.25, gap / 1000), walk.state);
}
function size() { if (owner === 'play' || gate?.active && owner === 'none') { sized = false; return; } sized = true; canvas.style.width = canvas.style.height = ''; walk.resize(innerWidth, innerHeight); hall?.resize(innerWidth, innerHeight); }
addEventListener('resize', () => { if (walk) size(); }); document.addEventListener('visibilitychange', () => { last = null; tune(); });
function back() { owner = 'room'; renderer.info.autoReset = false; hall.wake(); size(); hall.draw(); } // the hall has the screen again, drawn before anybody sees it

// A machine that draws the hall in software, or far too slowly for three seconds, is told of the other way to the projects, once.
let gaps = [], since = null, told = false;
function slow(now, gap) {
  if (told) return; gaps.push([now, gap]); while (now - gaps[0][0] > 3000) gaps.shift(); const middle = gaps.map(([, one]) => one).sort((a, b) => a - b)[gaps.length >> 1];
  if (middle <= 80 || gaps.length < 8) { since = null; return; } since ??= now; if (now - since > 3000) offerPages();
}
function offerPages() { told = true; const link = el('a', '', 'See the portfolio'); link.href = 'index.html#work'; say('This device draws the hall slowly.', [link], true); }
function software() { try { const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'); return /SwiftShader|llvmpipe|softpipe|Basic Render/i.test(`${gl.getParameter(gl.RENDERER)} ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''}`); } catch { return false; } }

/* ---------- a line of words over the picture ---------- */
function say(text, more = [], closes = false) {
  note.replaceChildren(); note.hidden = !text; if (!text) return; const words = el('span', '', text); note.append(words, ...more); if (closes) { const x = el('button', '', 'Close'); x.type = 'button'; x.addEventListener('click', () => { say(''); canvas.focus({ preventScroll: true }); }); note.append(x); }
}

/* ---------- what stands behind the machines ---------- */
// The visitor stands (or sits) at a machine and wants it.
function open(place, what) { if (what === 'play') void play(place.game); else if (what === 'project') openProject(place.key); else void readResume(); }

// The game's side of the page (README, "What the room gives").
let wished = null, telling = 0; // (wished: the wish itself, { key }: who wished it knows whether it is still the same one)
const host = {
  renderer, canvas, root: document.body, lowTier: coarse || innerWidth < 820, reducedMotion: reduced, sound: { on: () => heard, chosen: () => chosen, set: setSound },
  pixelRatio(w, h) { const own = (devicePixelRatio || 1) * Math.min(1, (screen.width || w) / w, (screen.height || h) / h); return Math.min(own, host.lowTier ? 1.5 : 2.2, Math.sqrt((host.lowTier ? 3e6 : 10e6) / Math.max(1, w * h))); },
  openProject: (key) => openProject(key), unavailable(game) { say(`${game.title} did not load. Check the connection, then try again.`, [], true); },
  enter() { clearTimeout(telling); say(''); walk.hold('play'); tune(); },
  // (left while its shaders were being made, a game's opening may never come to an end: the wish ends here, or no game would open again)
  leave() { clearTimeout(telling); wished = null; back(); walk.back(); hall.draw(); tune(); },
  loop(who, run = null) { const from = owner; owner = who; also = run; if (who === 'play') { if (from !== 'play') hall.sleep(); renderer.info.autoReset = true; } else if (who === 'room' && from !== 'room') back(); arm(); },
  draw() { hall.draw(); },
  // a copy of the picture that stands, so that hall and game pass into each other
  still(paint = () => hall.draw()) { paint(); const copy = document.createElement('canvas'); copy.width = canvas.width; copy.height = canvas.height; copy.getContext('2d').drawImage(canvas, 0, 0); return copy; },
  room: { get scene() { return hall.scene; }, get camera() { return camera; }, floorY: 0, lights: {}, exhibit: () => null, changed() { hall.touch(); }, moving() {} },
};
async function play(key, options = {}) {
  const game = findPlay(key); if (!game?.ready || wished || gate?.active) return false; const mine = wished = { key }; say(''); walk.hold('play'); tune();
  telling = setTimeout(() => { const no = el('button', '', 'Back'); no.type = 'button'; no.addEventListener('click', unwish); say(`Opening ${game.title}`, [no]); }, 350);
  if (!gate) await rest(); if (wished !== mine) return false; const ran = await gate.open(key, { walk: false, ...options }); if (wished && wished !== mine) return ran; clearTimeout(telling); wished = null;
  if (!gate.active) { if (note.textContent.startsWith('Opening')) say(''); if (walk.held.includes('play')) walk.back(); tune(); } return ran;
}
function unwish() { if (!wished || gate?.active) return; wished = null; clearTimeout(telling); say(''); void gate?.close(); walk.back(); tune(); canvas.focus({ preventScroll: true }); }
addEventListener('keydown', (event) => { if (event.key === 'Escape' && wished) unwish(); });

function openProject(key) {
  walk.hold('project'); remember(); tune(); if (pages?.openProject(key)) return; if (!pages) { void rest().then(() => { if (!pages?.openProject(key)) location.assign(`project-3d.html?project=${encodeURIComponent(key)}`); }); return; } walk.free('project'); tune();
}

async function readResume({ kept = false } = {}) {
  if (reader || reading) return; reading = true; walk.hold('resume'); tune();
  try { const { openReader } = await import('./arcade-resume-20270122.js'); if (!kept) history.pushState({ ...history.state, arcadeReader: true }, ''); reader = await openReader({ reduced: reduced(), close: () => (history.state?.arcadeReader ? history.back() : shutResume()) }); }
  catch (error) { console.warn('[arcade] the résumé', error); location.assign('assets/kefan-wu-resume.pdf'); }
  reading = false; if (reader && !history.state?.arcadeReader) void shutResume(); // (Back while it came)
}
async function shutResume() { const mine = reader; if (!mine) return; await mine.shut(); if (reader !== mine) return; reader = null; walk.free('resume'); canvas.focus({ preventScroll: true }); tune(); }
$('#arcade-resume').addEventListener('click', () => { say(''); void readResume(); });
addEventListener('popstate', () => {
  const { studioPlay, arcadeReader } = history.state || {}; if (reader && !arcadeReader) void shutResume(); else if (!reader && arcadeReader && hall) void readResume({ kept: true });
  if (studioPlay && gate && !gate.fetched && !gate.waiting) void play(studioPlay, { history: 'kept' }); // Forward to a game after a reload: the frame that would answer is not here yet
});
addEventListener('pagehide', () => { if (walk) remember(); }); addEventListener('pageshow', (event) => { if (event.persisted) try { sessionStorage.removeItem(RETURN); } catch {} });

/* ---------- sound: chosen at the entrance, off for whoever comes in another way ---------- */
// The choice is one for the hall and every game, and is kept (kw_snd: on, off). A small script in experience.html reads it before anything is drawn and shows the entrance's two buttons only where there is
// none yet; it also remembers a press that comes before this file does, and makes the sound's clock within that press, as some browsers want it (`arcadeClock`).
let heard = false, chosen = false, ground = null, asking = null, gone = false, played = false; try { const kept = localStorage.getItem(SOUND); heard = kept === 'on'; chosen = kept !== null; } catch {}
const button = $('#arcade-sound'), paint = () => { button.setAttribute('aria-pressed', String(heard)); };
function setSound(on) { if (chosen && on === heard) return; heard = on; chosen = true; try { localStorage.setItem(SOUND, on ? 'on' : 'off'); } catch {} paint(); tune(); }
// Resolves when the visitor has said how to come in: at once where nobody asks.
function entered() {
  if (html.dataset.enter === undefined) return Promise.resolve();
  return new Promise((yes) => { const take = () => { const how = html.dataset.enter; if (!how) return; setSound(how === 'sound'); yes(); }; document.addEventListener('arcade-enter', take); take(); });
}
paint(); button.addEventListener('click', () => { setSound(!heard); });
// Is one in the hall and wants to hear it? Not under a game (from the wish on), a project page, the résumé, or in another tab. The list and the map change nothing.
const inHall = () => heard && !gone && !document.hidden && html.dataset.state === 'ready' && owner === 'room' && !wished && !walk.held.some((why) => why !== 'map');
const ASKED = () => navigator.userActivation?.hasBeenActive ?? true; // (a browser lets sound begin with a press only)
function tune() {
  if (!inHall()) { if (gate?.active || wished) played = true; ground?.leave(!heard ? 'off' : document.hidden ? 'hidden' : 'game'); return; } if (ground) { ground.enter(); return; } if (!ASKED()) return;
  asking ||= import('./play/20270203/hall/hall-sound.js').then(({ createHallSound }) => { ground = createHallSound({ context: window.arcadeClock || null, places: walk.hall.places.filter((place) => place.kind === 'game'), phone: coarse, after: played ? 'game' : 'first' }); if (inHall()) ground.enter(); }, (error) => { asking = null; console.warn('[arcade] the hall\'s sound', error); });
}
for (const type of ['pointerup', 'keydown']) addEventListener(type, () => { if (heard) tune(); }, { capture: true, passive: true });
addEventListener('pagehide', () => { gone = true; ground?.cut(); }); addEventListener('pageshow', () => { if (gone) { gone = false; tune(); } });

/* ---------- what comes after the first picture ---------- */
let resting = null, rested = false;
function gateway() { host.renderer = renderer; return gate ||= createPlayGate(host); }
const script = (src) => new Promise((yes, no) => { const node = document.createElement('script'); node.src = src; node.onload = yes; node.onerror = () => no(new Error(src)); document.head.append(node); });
function rest() {
  return resting ||= (async () => {
    // The address of the hall itself is the entry one comes back to; a game or a project opened by the address lies on top of it.
    if (!asked.kept) { const url = new URL(location.href); for (const name of ['play', 'mode', 'seed', 'project', 'return']) url.searchParams.delete(name); const { studioPlay, arcadeReader, ...state } = history.state || {}; history.replaceState(state, '', url); }
    try {
      const [{ createStudioNavigation }] = await Promise.all([import('./studio-navigation.js?v=arcade-20270122'), window.projectData || script('project-data.js?v=real-20270118')]);
      pages = createStudioNavigation({ onActiveChange(active) { if (active) { walk.hold('project'); tune(); } else { covered = false; arm(); hall.touch(); hall.frame(0); walk.free('project'); tune(); } }, onCovered() { covered = true; arm(); } });
    } catch (error) { console.warn('[arcade] project pages open by themselves', error); }
    void document.fonts?.load('600 16px Inter'); gateway(); rested = true; if (software()) offerPages();
    (globalThis.requestIdleCallback || setTimeout)(() => { void gate.prepare(); }); // what every game needs, so that the first one opens sooner
  })();
}

/* ---------- for tests and films ---------- */
window.__exp = {
  THREE, asked, get renderer() { return renderer; }, get camera() { return camera; }, get scene() { return hall?.scene; }, get hall() { return hall; }, get walk() { return walk?.hooks; }, get play() { return gate?.hooks; }, get gate() { return gate; }, get pages() { return pages?.snapshot() || null; }, get reader() { return reader?.state() || null; },
  get state() { return failed ? 'failed' : gate?.active ? 'game' : pages?.snapshot().open ? 'project' : reader ? 'resume' : html.dataset.state === 'ready' ? 'hall' : html.dataset.state === 'entrance' ? 'entrance' : 'loading'; }, get rested() { return rested; }, get owner() { return owner; }, get sound() { return { on: heard, hums: !!ground?.audio.running }; }, get ground() { return ground; }, plays: () => readyPlays().map((one) => one.key),
  counts: () => ({ textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries, programs: renderer.info.programs.length, nodes: document.querySelectorAll('*').length }), open: (id, what) => open(walk.hall.places.find((place) => place.id === id), what), lose: () => renderer.forceContextLoss(),
};
start().catch(fail);
