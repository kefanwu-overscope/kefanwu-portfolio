// The walking, put together for a page: rules (walk-core.js), hands (walk-input.js), map (walk-map.js), the camera, the plate of the machine in reach and the first hint.
// The page gives a hall (walk-hall.js), a camera and a canvas, calls update(seconds) once a frame, and is told what the visitor wants to open. See walk.md.
import * as core from './walk-core.js';
import { createWalkInput } from './walk-input.js';
import { createWalkMap } from './walk-map.js';
import { placeOf } from './walk-hall.js';

const el = (tag, name, text = '') => { const node = document.createElement(tag); node.className = name; if (text) node.textContent = text; return node; };
// The first hint: how to walk, to look and to play, in pictures and three or four words each, for the hands that are there.
const drawing = (box, inner) => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
const HINTS = {
  mouse: [['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>', 'Walk', 'is-keys'], [drawing('0 0 40 36', '<rect x="12.500" y="5" width="15" height="26" rx="7.500"/><path d="M20 5v9M6 14l-4 4 4 4M34 14l4 4-4 4"/>'), 'Drag to look'], [drawing('0 0 30 36', '<path d="M8 6v20l5-4.500 3.500 8 4-1.800-3.400-7.700H24z"/>'), 'Click a machine']],
  // (for who came with Tab, and for who has just had the mouse caught)
  keys: [['<kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd>', 'Walk and turn', 'is-keys'], ['<kbd>M</kbd>', 'List of machines'], ['<kbd>E</kbd>', 'Play or open']],
  caught: [[drawing('0 0 40 36', '<rect x="12.500" y="5" width="15" height="26" rx="7.500"/><path d="M20 5v9M6 14l-4 4 4 4M34 14l4 4-4 4"/>'), 'The mouse looks'], ['<kbd>Esc</kbd>', 'Free the mouse'], [drawing('0 0 30 36', '<circle cx="15" cy="18" r="11"/><circle cx="15" cy="18" r="1.500"/>'), 'Click what you aim at']],
  touch: [[drawing('0 0 36 36', '<circle cx="18" cy="18" r="15"/><path d="M18 26V11M12 16.500l6-6 6 6"/>'), 'Left thumb walks'], [drawing('0 0 36 36', '<circle cx="18" cy="18" r="15"/><path d="M8 18h20M13 12.500L7.500 18l5.500 5.500M23 12.500l5.500 5.500-5.500 5.500"/>'), 'Right thumb looks'], [drawing('0 0 36 36', '<circle cx="18" cy="18" r="6"/><circle cx="18" cy="18" r="14" stroke-dasharray="5 6"/>'), 'Tap a machine']],
  pad: [[drawing('0 0 36 36', '<circle cx="18" cy="18" r="15"/><path d="M18 26V11M12 16.500l6-6 6 6"/>'), 'Left stick walks'], [drawing('0 0 36 36', '<circle cx="18" cy="18" r="15"/><path d="M8 18h20"/>'), 'Right stick looks'], ['<kbd>A</kbd>', 'Play']],
};
// What a place offers, the first with E, a click or a tap: [{ what, text }]. A machine whose first offer is its project is only visited, its page is opened there.
const OFFERS = { game: [{ what: 'play', text: 'Play' }], display: [{ what: 'project', text: 'Open project' }], resume: [{ what: 'resume', text: 'Read the résumé' }] };

// onAim(place, why): the visitor turns to a machine, or away from it (null), before he wants it. why: 'near' he stands there, 'way' he walks there, 'over' he points at it, 'list' he is at its row in the list. The page fetches its game then.
// onOpen(place, what): the visitor stands (or sits) at a machine and wants it: 'play', 'project' or 'resume', or what the page's own offers(place) call it.
// at: a pose to start from ({ x, y, yaw, pitch }); reduced(): the reader wants little motion.
export function createWalk({ hall, camera, surface, root = document.body, onOpen = () => {}, onAim = () => {}, reduced = () => false, at = null, hints = true, feel = {}, offers = (place) => OFFERS[place.kind] }) {
  const state = core.create({ hall, at, reduced: reduced() }), box = el('div', 'walk-hud'), dot = el('div', 'walk-aim'), aimed = el('b', 'walk-aimed'), blink = el('div', 'walk-blink'), hint = el('div', 'walk-hint'), live = el('div', 'walk-live');
  // the plate: the machine's name, its line, and what one can do here
  const card = el('section', 'walk-card'), sign = el('b', 'walk-sign'), of = el('span', 'walk-of'), line = el('span', 'walk-line'), head = el('div', 'walk-head'), acts = el('div', 'walk-acts'), action = el('button', 'walk-do'), key = el('kbd', 'walk-key', 'E'), what = el('span', 'walk-what'), also = el('button', 'walk-also');
  action.type = also.type = 'button'; card.hidden = true; card.setAttribute('aria-label', 'Here'); action.append(key, what); head.append(sign, of, line); acts.append(action, also); card.append(head, acts); for (const one of [dot, blink]) one.setAttribute('aria-hidden', 'true'); dot.append(aimed); surface.classList.add('walk-surface'); live.setAttribute('aria-live', 'polite'); hint.hidden = !hints; box.append(blink, dot, hint, card, live); root.append(box);
  const holds = new Set(); let trip = null, offered = undefined, shown = '', walked = 0, went = false, width = 1, height = 1, manual = false, wish = null, stirred = true, fading = 0, mouse = null, moused = false, over = null, catches = 0;
  camera.rotation.order = 'YXZ';

  const input = createWalkInput({ surface, root: box, feel, onTap: tap, onAct: act, onMap: () => map.toggle(), onKind: (kind) => { box.dataset.kind = kind; key.textContent = kind === 'pad' ? 'A' : 'E'; if (!hint.hidden && !fading) say(kind); }, onCaught: (yes) => { dot.classList.toggle('is-on', yes); surface.classList.toggle('is-caught', yes); moused = true; if (yes && hints && catches++ < 2) tell('caught', 6000); else if (!yes && hint.dataset.says === 'caught') { clearTimeout(fading); fading = 0; hinted(); } } });
  const map = createWalkMap({ hall, root: box, onGo: (id) => { surface.focus?.({ preventScroll: true }); if (id === 'entrance') void go(id); else void visit(hall.places.find((p) => p.id === id)); }, onOpen: (yes) => (yes ? hold('map') : free('map')), onAim: (id) => onAim(hall.places.find((p) => p.id === id) || null, 'list') });
  function say(kind) { hint.dataset.says = kind; hint.replaceChildren(...HINTS[kind].map(([picture, words, more = '']) => { const one = el('span', `walk-how ${more}`), art = el('i', 'walk-art'); art.innerHTML = picture; one.append(art, el('span', '', words)); return one; })); }
  function hinted() { if (hint.hidden || fading) return; hint.classList.add('is-gone'); fading = setTimeout(() => { hint.hidden = true; }, 420); }
  function tell(kind, ms) { clearTimeout(fading); say(kind); hint.hidden = false; hint.classList.remove('is-gone'); fading = setTimeout(() => { fading = 0; hinted(); }, ms); }
  const first = globalThis.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'mouse'; box.dataset.kind = first; say(first);

  // ---- what a tap, E and the map lead to ----
  function under(x, y) { // the machine under a point of the picture; a finger may miss by a little
    const r = surface.getBoundingClientRect(), now = core.pose(state), t = Math.tan(camera.fov * Math.PI / 360), sin = Math.sin(now.yaw), cos = Math.cos(now.yaw), sp = Math.sin(now.pitch), cp = Math.cos(now.pitch);
    const cast = (px, py) => { const u = ((px - r.left) / r.width * 2 - 1) * t * r.width / r.height, v = (1 - (py - r.top) / r.height * 2) * t, ahead = cp - v * sp; return core.pick(hall, now, { x: u * cos - ahead * sin, y: u * sin + ahead * cos, z: sp + v * cp })?.place || null; };
    return cast(x, y) || [[0, -16], [16, 0], [-16, 0], [0, 16]].map(([dx, dy]) => cast(x + dx, y + dy)).find(Boolean) || null;
  }
  function tap(x, y, how) {
    const r = surface.getBoundingClientRect(), place = how === 'caught' ? under(r.left + r.width / 2, r.top + r.height / 2) : under(x, y);
    if (!place) return false; void visit(place); return true;
  }
  // What the mouse is over, or what the caught mouse aims at: the pointer changes, and the aim says the name.
  function point() {
    if (!moused) return; moused = false; const { caught } = input, r = caught && surface.getBoundingClientRect(), place = state.trip ? null : caught ? under(r.left + r.width / 2, r.top + r.height / 2) : mouse && under(...mouse); if (place === over && !caught) return; if (place !== over && !state.trip) onAim(place || here(), place ? 'over' : 'near'); over = place;
    surface.classList.toggle('is-over', !!place && !caught); dot.classList.toggle('is-over', !!place); const name = caught && place && place.id !== offered ? place.name : ''; if (aimed.textContent !== name) aimed.textContent = name;
  }
  const over_ = (event) => { mouse = event.pointerType === 'mouse' ? [event.clientX, event.clientY] : null; moused = true; }, gone = () => { mouse = null; moused = true; };
  surface.addEventListener('pointermove', over_); surface.addEventListener('pointerleave', gone);
  const here = () => (state.near && !state.trip && hall.places.find((p) => p.id === state.near)) || null;
  function act() { if (state.trip && !state.trip.up) { hurry(); return; } const place = here(); if (place) void visit(place); }
  // Who points at the same machine once more, or presses E on the way, is there at once.
  function hurry() { if (core.jump(state, hall)) heard(state.events.splice(0)); }
  // Where one sees all of a machine and its sign, in the window as it is now.
  const view = (place) => (place && place !== hall.entrance ? core.showOf(hall, place, { aspect: width / height, across: hall.across }) : null);
  // (the second button: it opens what it says at once, one stands there already)
  async function other() { const place = here(), wanted = place && offers(place)[1]; if (!wanted || holds.size) return; await input.release(); if (!holds.size) onOpen(place, wanted.what); }
  // Go there; then a game or the resume opens. To play one goes to the play spot, for anything else to where one sees all of it. A place that offers its project
  // first is only visited: the page opens with the button, or when one points at it again from near by.
  async function visit(place) {
    if (!place || holds.size) return false; if (state.trip?.to === place.id && !state.trip.up) { hurry(); return true; }
    const close = state.near === place.id && !state.trip, [first] = offers(place), look = first.what === 'project';
    if (first.what !== 'play' && close) { await input.release(); onOpen(place, first.what); return true; }
    if (!close) onAim(place, 'way'); const going = go(place.id, { view: first.what !== 'play' }); if (state.trip && first.what === 'play') state.trip.play = true; // (the hall's music goes on the way to the seat)
    if (!(await going)) return false; if (look) return true; await input.release(); if (!holds.size) onOpen(place, first.what); return true;
  }
  // Resolves true at the spot, false if the visitor took over or there is no way. view: not to the play spot but to where one sees all of it.
  function go(id, { view: whole = false, ...options } = {}) {
    const place = id === 'entrance' ? hall.entrance : placeOf(hall, id); trip?.done(false); went ||= !options.cut; if (!place) return Promise.resolve(false);
    return new Promise((resolve) => {
      const mine = { done(yes) { if (trip === mine) trip = null; resolve(yes); } }; trip = mine; state.reduced = reduced();
      if (!core.go(state, hall, place.id, whole ? { ...options, to: view(place) } : options)) { mine.done(false); return; } if (!state.trip) heard(state.events); blink.classList.toggle('is-on', !!state.trip?.hurried);
    });
  }
  function heard(events) {
    for (const { type, id } of events) {
      if (type === 'arrive') { const place = hall.places.find((p) => p.id === id) || hall.entrance; live.textContent = `You are at ${place.name}. ${place.title && place.title !== place.line ? `${place.title}. ` : ''}${place.line}`.trim(); blink.classList.remove('is-on'); moused = true; trip?.done(true); } else if (type === 'taken') { blink.classList.remove('is-on'); trip?.done(false); }
    }
  }

  // ---- once a frame ----
  function show(force = false) {
    const now = core.pose(state), to = core.toThree(now), text = `${now.x.toFixed(4)} ${now.y.toFixed(4)} ${now.z.toFixed(4)} ${now.yaw.toFixed(5)} ${now.pitch.toFixed(5)}`; if (text === shown && !force) return false; shown = text; moused = true;
    camera.position.set(...to.position); camera.rotation.set(to.pitch, to.yaw, 0); camera.updateMatrixWorld(); map.update(now, state.near); return true;
  }
  function offer() {
    const id = state.trip || holds.size ? null : state.near; if (id === offered) return; offered = id; const place = id && hall.places.find((p) => p.id === id); if (!state.trip && !holds.size) onAim(place || null, 'near'); card.hidden = !place; box.classList.toggle('is-here', !!place); if (!place) return;
    const [first, second] = offers(place); sign.textContent = place.name; of.textContent = place.title === place.line ? '' : place.title; of.hidden = !of.textContent; line.textContent = place.line; line.hidden = !place.line; what.textContent = first.text; also.hidden = !second; also.textContent = second?.text || '';
  }
  function tick(seconds) {
    if (holds.size && !state.trip?.up) { offer(); return show(); } state.reduced = reduced(); const asked = wish ? { forward: 0, side: 0, fast: 0, turn: 0, up: 0, ...wish } : input.take(seconds);
    if (asked.turn || asked.up) { state.events.length = 0; core.look(state, asked.turn, asked.up); heard(state.events.splice(0)); }
    const before = state.walked; heard(core.advance(state, asked, seconds, hall)); if (state.trip?.hurried && state.trip.index * core.STEP > 0.2) hurry(); if (card.hidden || box.dataset.kind !== 'touch') walked += state.walked - before; if (went || walked > 0.8) hinted(); offer(); const moved = show(); point(); return moved;
  }
  function resize(w = surface.clientWidth || innerWidth, h = surface.clientHeight || innerHeight) { [width, height] = [w, h]; camera.aspect = w / h; camera.fov = core.lens(w / h, hall.across); camera.updateProjectionMatrix(); stirred = moused = true; }

  // ---- while something else has the visitor (a play, the resume, a project page, the open map) the walking stands still ----
  function hold(why = 'play') { if (!holds.size) { core.stop(state); trip?.done(false); input.enable(false); } holds.add(why); if (why !== 'map') { map.hide(true); box.classList.add('is-away'); } offer(); }
  function free(why = 'play') { holds.delete(why); if (holds.size) return; map.hide(false); box.classList.remove('is-away'); input.enable(true); offer(); show(true); }
  action.addEventListener('click', () => { act(); surface.focus?.({ preventScroll: true }); }); also.addEventListener('click', () => void other());
  (globalThis.requestIdleCallback || ((run) => setTimeout(run, 200)))(() => core.graph(hall)); // (the first trip then starts without a wait)
  resize(); show(true); offer();

  const walk = {
    // Call it once a frame with the seconds since the last one. True if the picture changed.
    update(seconds) { if (manual) return false; const moved = tick(seconds) || stirred; stirred = false; return moved; },
    go, resize, hold, free, input, map, state, hall, visit: (id) => visit(placeOf(hall, id)),
    // The words of the places have changed (a game can be played now, or not any more).
    refresh() { offered = undefined; offer(); },
    // A play was left: walking again, where one sees the whole machine, at once: the curtain is still closed then.
    back() { const place = hall.places.find((p) => p.id === (state.seat?.id || state.at)), to = view(place); core.getUp(state, hall, { cut: true }); if (to && core.go(state, hall, place.id, { cut: true, to })) heard(state.events.splice(0)); free('play'); show(true); },
    pose: () => core.pose(state), // (who sits in a machine, or stands with the nose at it, comes back to where one sees it)
    saved() { const place = hall.places.find((p) => p.id === (state.seat?.id || state.at)), to = view(place); return to ? { x: +to.x.toFixed(3), y: +to.y.toFixed(3), yaw: +to.yaw.toFixed(4), pitch: +to.pitch.toFixed(4), at: place.id } : core.saved(state); }, put(pose) { trip?.done(false); core.put(state, hall, pose); show(true); },
    get moving() { return !!state.trip || state.vx !== 0 || state.vy !== 0; }, get held() { return [...holds]; },
    dispose() { clearTimeout(fading); trip?.done(false); surface.removeEventListener('pointermove', over_); surface.removeEventListener('pointerleave', gone); surface.classList.remove('walk-surface', 'is-over'); input.dispose(); map.dispose(); box.remove(); },
  };
  // For tests and films: window.__exp.walk. With manual(true) time only moves in step(); input() stands in for the hands.
  walk.hooks = {
    pose: walk.pose, go, visit: walk.visit, back: walk.back, put: walk.put, saved: walk.saved, places: () => hall.places.map(({ id, key: project, game, name, line, kind, seated }) => ({ id, project, game, name, line, kind, seated })), pick: (x, y) => under(x, y)?.id || null, path: (id) => { const s = core.spotOf(hall, placeOf(hall, id)); return core.findPath(hall, state.x, state.y, s.x, s.y); },
    manual(yes = true) { manual = yes; }, input(one) { wish = one; }, step(seconds, { rate = 60 } = {}) { for (let i = 0, n = Math.max(1, Math.round(seconds * rate)); i < n; i++) tick(1 / rate); return core.pose(state); },
    get state() { const { x, y, yaw, pitch, near, at: here, seat } = state; return { x, y, yaw, pitch, near, at: here, seat: seat?.id || null, trip: state.trip ? { to: state.trip.to, seconds: state.trip.seconds, long: state.trip.long } : null, caught: input.caught, kind: input.kind, held: [...holds], map: map.opened }; },
    room: () => core.room(hall, state.x, state.y), hall,
  };
  return walk;
}
