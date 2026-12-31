// The joined walking (play/20270204/walk/walk.js) with three.js' own camera on a page made of stand-ins: what opens when, who holds the visitor, what the map does.
// This is not a browser: sizes, looks and real fingers are for walk-browser.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from '../../vendor/three/0.185.0/build/three.core.js';
import { readHall } from '../../play/20270204/walk/walk-hall.js';

class Node_ extends EventTarget {
  constructor(tag) { super(); this.tag = tag; this.attributes = new Map(); this.children = []; this.parent = null; this.data = {}; this.style = {}; this.hidden = false; this.text = ''; const node = this; this.dataset = new Proxy({}, { get: (_, k) => node.attributes.get(`data-${String(k)}`), set: (_, k, v) => (node.attributes.set(`data-${String(k)}`, String(v)), true) }); const names = () => new Set((node.attributes.get('class') || '').split(' ').filter(Boolean)), keep = (set) => node.attributes.set('class', [...set].join(' ')); this.classList = { add: (...n) => keep(new Set([...names(), ...n])), remove: (...n) => { const s = names(); n.forEach((x) => s.delete(x)); keep(s); }, contains: (n) => names().has(n), toggle: (n, on = !names().has(n)) => { const s = names(); if (on) s.add(n); else s.delete(n); keep(s); return on; } }; }
  get className() { return this.attributes.get('class') || ''; } set className(v) { this.attributes.set('class', v); } get id() { return this.attributes.get('id') || ''; }
  setAttribute(n, v) { if (n === 'hidden') this.hidden = true; this.attributes.set(n, String(v)); } getAttribute(n) { return this.attributes.get(n) ?? null; } removeAttribute(n) { this.attributes.delete(n); } hasAttribute(n) { return this.attributes.has(n); }
  append(...all) { for (const one of all) { if (typeof one === 'object') { one.parent = this; this.children.push(one); } else this.text += one; } } replaceChildren(...all) { this.children = []; this.text = ''; this.append(...all); } remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this); this.parent = null; }
  set innerHTML(v) { this.replaceChildren(new Node_('i')); } get firstChild() { return this.children[0]; } get firstElementChild() { return this.children[0]; } get isConnected() { return true; } get textContent() { return this.text + this.children.map((c) => c.textContent).join(''); } set textContent(v) { this.children = []; this.text = v; }
  get clientWidth() { return this.className.includes('walk-big') ? 520 : this.width || 146; } get clientHeight() { return this.className.includes('walk-big') ? 640 : this.height || 180; } getBoundingClientRect() { return { left: 0, top: 0, width: this.width || 100, height: this.height || 48 }; }
  focus() { document.activeElement = this; } click() { this.dispatchEvent(new Event('click')); } setPointerCapture() {} scrollIntoView() {} matches(what) { return what.split(',').some((w) => { w = w.trim(); return w === this.tag || (w.startsWith('.') && this.classList.contains(w.slice(1))) || (w.startsWith('[role="') && this.getAttribute('role') === w.slice(7, -2)); }); } closest(what) { return this.matches(what) ? this : this.parent?.closest?.(what) || null; } contains(o) { return o === this || this.children.some((c) => c.contains(o)); }
  getContext() { return { measureText: (t) => ({ width: t.length * 9 }) }; } all() { return [this, ...this.children.flatMap((c) => c.all())]; }
}
Object.assign(globalThis, { innerWidth: 1440, innerHeight: 900, window: globalThis, getComputedStyle: () => ({ getPropertyValue: () => '132', fontFamily: 'Inter' }), ResizeObserver: class { observe() {} disconnect() {} }, matchMedia: () => ({ matches: false }) });
const page = new EventTarget(); globalThis.addEventListener = page.addEventListener.bind(page); globalThis.removeEventListener = page.removeEventListener.bind(page);
globalThis.document = Object.assign(new EventTarget(), { createElement: (t) => new Node_(t), createElementNS: (_, t) => new Node_(t), hidden: false, pointerLockElement: null, activeElement: null }); document.body = new Node_('body'); document.activeElement = document.body;
const { createWalk } = await import('../../play/20270204/walk/walk.js');

const layout = JSON.parse(readFileSync(process.env.WALK_LAYOUT || new URL('../studio-play-20270119/hall/layout.json', import.meta.url), 'utf8')), hall = readHall(layout), soon = () => new Promise((done) => setTimeout(done, 5));
function hallPage({ still = false, at = null, width = 1440, height = 900, ...more } = {}) {
  document.body = new Node_('body'); const surface = Object.assign(new Node_('canvas'), { width, height }), opened = [], wanted = [], camera = new PerspectiveCamera(50, 1, 0.05, 60); surface.requestPointerLock = () => { document.pointerLockElement = surface; document.dispatchEvent(new Event('pointerlockchange')); return Promise.resolve(); }; document.exitPointerLock = () => { document.pointerLockElement = null; document.dispatchEvent(new Event('pointerlockchange')); };
  document.activeElement = surface; const walk = createWalk({ hall, camera, surface, reduced: () => still, at, onOpen: (place, what) => { opened.push(place.id); wanted.push(what); walk.hold('play'); }, ...more }); walk.resize(width, height); walk.hooks.manual(true);
  const key = (code, type = 'keydown', on = page, more = {}) => { const e = Object.assign(new Event(type, { cancelable: true, bubbles: true }), { code, key: more.key || code }); if (on !== page) on.dispatchEvent(e); else { Object.defineProperty(e, 'target', { value: surface }); page.dispatchEvent(e); } return e; };
  const press = (x, y, kind = 'mouse') => { for (const type of ['pointerdown', 'pointerup']) { const e = Object.assign(new Event(type, { cancelable: true }), { pointerId: 1, pointerType: kind, clientX: x, clientY: y, button: 0 }); surface.dispatchEvent(e); } };
  return { walk, camera, surface, opened, wanted, key, press, part: (name) => document.body.all().find((n) => n.classList.contains(name)), rows: () => document.body.all().filter((n) => n.classList.contains('walk-row')) };
}

test('the camera of three.js stands and looks where the rules say, and a point of the picture meets the machine drawn there', () => {
  const p = hallPage(); let hits = 0;
  for (const place of hall.places) for (const [x, y] of [[0, 1.5], [1.2, 6], [-2, 9]]) {
    const s = p.walk.hooks; s.put({ x, y, yaw: Math.atan2(-(place.middle.x - x), place.middle.y - y) + 0.2, pitch: -0.12 }); const now = s.pose(); assert.ok(Math.abs(p.camera.position.x - now.x) < 1e-9 && Math.abs(p.camera.position.z + now.y) < 1e-9);
    for (const spot of [[0.31, 0.44], [0.5, 0.5], [0.72, 0.61], [0.4, 0.7]]) { const far = new Vector3(spot[0] * 2 - 1, 1 - spot[1] * 2, 0.5).unproject(p.camera).sub(p.camera.position).normalize(), id = s.pick(spot[0] * 1440, spot[1] * 900); if (!id) continue; const hit = hall.solids.filter((one) => one.id === id || one.of === id); hits++; // the ray must pass over the machine's footprint below its height
      let inside = false; for (let t = 0; t < 30 && !inside; t += 0.02) { const px = now.x + far.x * t, py = now.y - far.z * t, pz = now.z + far.y * t; inside = pz > -0.05 && hit.some((one) => pz < one.height + 0.05 && one.edges.length && near(one.points, px, py)); } assert.ok(inside, `${place.id} ${spot}: ${id}`); }
  }
  assert.ok(hits > 60, `${hits}`); p.walk.dispose(); assert.equal(document.body.children.length, 0);
});
const near = (points, x, y) => { let odd = false, least = Infinity; for (let i = 0, j = points.length - 1; i < points.length; j = i++) { const [ax, ay] = points[i], [bx, by] = points[j]; if (ay > y !== by > y && x < (bx - ax) * (y - ay) / (by - ay) + ax) odd = !odd; const t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); least = Math.min(least, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay))); } return odd || least < 0.35; };

test('a click on a machine: there by itself, then it opens; back out one stands in front of it, and E opens it again', async () => {
  const p = hallPage(); for (const place of hall.places.filter((one) => one.kind === 'game')) {
    p.opened.length = 0; void p.walk.visit(place.id); await soon(); assert.equal(p.walk.hooks.state.trip?.to, place.id); p.walk.hooks.step(3.7); await soon(); await soon(); assert.deepEqual(p.opened, [place.id]); assert.deepEqual(p.walk.held, ['play']); assert.ok(p.part('walk-hud').classList.contains('is-away'));
    const stood = p.walk.pose(); p.walk.hooks.input({ forward: 1 }); p.walk.hooks.step(0.5); assert.deepEqual(p.walk.pose(), stood, 'nothing moves while a play is open'); p.walk.hooks.input(null); p.walk.back(); p.walk.hooks.step(1); const s = p.walk.hooks.state; assert.equal(s.seat, null); assert.equal(s.near, place.id); assert.ok(p.walk.hooks.room() >= 0.2999); assert.equal(p.part('walk-card').hidden, false); assert.equal(p.part('walk-sign').textContent, place.name); assert.equal(p.part('walk-what').textContent, 'Play'); assert.equal(p.part('walk-also').hidden, true);
    p.opened.length = 0; p.key('KeyE'); await soon(); p.walk.hooks.step(3.7); await soon(); await soon(); assert.deepEqual(p.opened, [place.id]); p.walk.back(); p.walk.hooks.step(1);
  } p.walk.dispose();
});
test('an exhibit without a game is visited, and opens only when asked for there', async () => {
  const p = hallPage(); for (const place of hall.places.filter((one) => one.kind === 'display')) { p.opened.length = 0; void p.walk.visit(place.id); await soon(); p.walk.hooks.step(3.7); await soon(); assert.deepEqual(p.opened, []); assert.equal(p.part('walk-sign').textContent, place.name); assert.equal(p.part('walk-what').textContent, 'Open project'); p.part('walk-do').click(); await soon(); await soon(); assert.deepEqual(p.opened, [place.id]); assert.equal(p.wanted.at(-1), 'project'); p.walk.back(); p.walk.hooks.step(0.2); } p.walk.dispose();
});
test('one looks at a machine from where all of it is in the picture: an exhibit when visited, a game when one has left it; and comes back there from its page', async () => {
  for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 844, height: 390 }]) {
    const p = hallPage(size), card = p.part('walk-card'); for (const place of hall.places) {
      p.opened.length = 0; void p.walk.visit(place.id); await soon(); p.walk.hooks.step(3.7); await soon(); await soon(); if (p.opened.length) p.walk.back(); p.walk.hooks.step(0.3); const s = p.walk.hooks.state; assert.equal(s.near, place.id); assert.equal(card.hidden, false); assert.ok(p.walk.hooks.room() >= 0.2999);
      const own = hall.solids.filter((one) => one.id === place.id || one.of === place.id), top = Math.max(...own.map((one) => one.height)), at = new Vector3(place.middle.x, top - 0.25, -place.middle.y).project(p.camera); assert.ok(Math.abs(at.x) < 0.75 && at.y < 1 && at.y > 0, `${place.id}: its sign stands at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}`);
      const saved = p.walk.saved(), again = hallPage({ ...size, at: saved }); again.walk.hooks.step(0.3); assert.equal(again.walk.hooks.state.near, place.id); assert.ok(Math.hypot(again.walk.state.x - s.x, again.walk.state.y - s.y) < 0.01); again.walk.dispose();
    } p.walk.dispose();
  }
});
test('a click on the screen or the sign beside a machine means the machine; the mouse shows what can be clicked; the caught mouse says what it aims at', async () => {
  const p = hallPage(), s = p.walk.hooks, over = (x, y) => { p.surface.dispatchEvent(Object.assign(new Event('pointermove'), { pointerId: 1, pointerType: 'mouse', clientX: x, clientY: y })); s.step(0.02); }; assert.ok(p.surface.classList.contains('walk-surface'));
  s.put({ x: 0.1, y: 5.7, yaw: 0 }); const screen = [720, 330]; assert.equal(s.pick(...screen), 'full-throttle'); over(...screen); assert.ok(p.surface.classList.contains('is-over')); over(720, 20); assert.ok(!p.surface.classList.contains('is-over'));
  s.put({ x: 0.1, y: 5.7, yaw: 0, pitch: 1.2 }); p.press(720, 300); assert.equal(p.walk.input.caught, true); assert.match(p.part('walk-hint').textContent, /The mouse looks.*Free the mouse/); s.step(0.02); assert.equal(p.part('walk-aimed').textContent, ''); s.put({ x: 0.1, y: 5.7, yaw: 0 }); s.step(0.02); assert.equal(p.part('walk-aimed').textContent, 'FULL THROTTLE'); await p.walk.input.release(); p.walk.dispose();
});
test('from the door every machine with a seat is opened by its own screen and sign, seen over the seat of the one before it', () => {
  const p = hallPage({ at: { x: 0, y: 0.8, yaw: 0.02, pitch: 0 } }), s = p.walk.hooks; s.step(0.02);
  for (const [id, z] of [['cone-rush', 1.1], ['cone-rush', 1.9], ['hot-lap', 1.1], ['hot-lap', 1.9], ['full-throttle', 1.4], ['keep-your-cool', 1.5], ['keep-your-cool', 2.4]]) {
    const { center } = layout.items.find((one) => one.id === id).play.screen, at = new Vector3(center[0], z, -center[1]).project(p.camera); assert.equal(s.pick((at.x + 1) * 720, (1 - at.y) * 450), id, `${id} at ${z} m`);
  } p.walk.dispose();
});
test('a far way is blinked over; who points once more, or presses E on the way, is there at once', async () => {
  const p = hallPage(), s = p.walk.hooks, far = hall.places.find((one) => one.id === 'jacket'), close = hall.places.find((one) => one.id === 'hot-lap'), dark = () => p.part('walk-blink').classList.contains('is-on');
  s.put({ x: 0, y: 18.6, yaw: 0 }); void p.walk.visit(far.id); await soon(); assert.ok(dark()); s.step(0.1); assert.ok(s.state.trip); s.step(0.2); assert.equal(s.state.trip, null); assert.equal(s.state.at, far.id); assert.ok(!dark()); assert.deepEqual(p.opened, []);
  void p.walk.go(close.id); await soon(); s.step(0.1); p.key('KeyS'); s.step(0.05); assert.ok(!dark(), 'who takes over sees again'); p.key('KeyS', 'keyup'); s.step(0.5);
  s.put({ x: 0, y: 1.1, yaw: 0 }); void p.walk.visit(close.id); await soon(); assert.ok(!dark()); s.step(0.4); assert.ok(s.state.trip); void p.walk.visit(close.id); await soon(); await soon(); assert.equal(s.state.trip, null); assert.deepEqual(p.opened, [close.id]); p.walk.back(); s.step(0.2);
  s.put({ x: 0, y: 1.1, yaw: 0 }); p.opened.length = 0; void p.walk.visit(close.id); await soon(); s.step(0.4); p.key('KeyE'); await soon(); await soon(); assert.deepEqual(p.opened, [close.id]); p.walk.dispose();
});
test('who takes over on the way arrives nowhere and opens nothing; a second wish replaces the first', async () => {
  const p = hallPage(), [a, , b] = hall.places; let went = null; void p.walk.go(a.id).then((v) => { went = v; }); p.walk.hooks.step(0.4); p.key('KeyS'); p.walk.hooks.step(0.1); await soon(); assert.equal(went, false); p.key('KeyS', 'keyup'); p.walk.hooks.step(4); assert.deepEqual(p.opened, []); void p.walk.visit(a.id); await soon(); p.walk.hooks.step(0.4); void p.walk.visit(b.id); await soon(); p.walk.hooks.step(3.7); await soon(); await soon(); assert.deepEqual(p.opened, [b.id]); p.walk.dispose();
});
test('the list: M opens it at the machine in reach, arrows and Home go through it, Escape gives the focus back, a pick goes there; the entrance too', async () => {
  const p = hallPage(); await soon(); p.key('KeyM'); assert.equal(p.walk.map.opened, true); assert.deepEqual(p.walk.held, ['map']); const rows = p.rows(); assert.equal(rows.length, hall.places.length + 1); assert.equal(document.activeElement, rows[0]); const panel = p.part('walk-list'); assert.equal(panel.hidden, false); assert.equal(panel.getAttribute('role'), 'dialog');
  p.key('ArrowDown', 'keydown', panel, { key: 'ArrowDown' }); assert.equal(document.activeElement, rows[1]); p.key('End', 'keydown', panel, { key: 'End' }); assert.equal(document.activeElement, rows.at(-1)); p.key('Tab', 'keydown', panel, { key: 'Tab' }); assert.ok(document.activeElement.classList.contains('walk-close')); p.key('Escape', 'keydown', panel, { key: 'Escape' }); assert.equal(p.walk.map.opened, false); assert.equal(document.activeElement, p.surface); assert.deepEqual(p.walk.held, []);
  p.key('KeyM'); const second = p.rows()[1], place = hall.places.filter((one) => one.kind === 'game')[1]; assert.ok(second.textContent.startsWith(place.name)); second.click(); assert.equal(document.activeElement, p.surface, 'a pick gives the keys back to the hall'); await soon(); p.walk.hooks.step(3.7); await soon(); await soon(); assert.deepEqual(p.opened, [place.id]); p.walk.back(); p.walk.hooks.step(1); p.key('KeyM'); assert.equal(document.activeElement.getAttribute('aria-current'), 'location'); p.rows().at(-1).click(); await soon(); p.walk.hooks.step(3.7); const s = p.walk.pose(); assert.ok(Math.hypot(s.x - hall.start.x, s.y - hall.start.y) < 1e-6); p.walk.dispose();
});
test('the mouse: caught by a click on nothing, let go before a play opens; reduced motion cuts; two holds need two frees', async () => {
  let p = hallPage({ still: true }); const s = p.walk.hooks; s.put({ x: hall.start.x, y: hall.start.y, yaw: 0, pitch: 1.2 }); p.press(720, 300); assert.equal(p.walk.input.caught, true); void p.walk.visit(hall.places[0].id); await soon(); await soon(); assert.equal(p.walk.input.caught, false); assert.deepEqual(p.opened, [hall.places[0].id]); p.walk.hold('page'); p.walk.back(); assert.deepEqual(p.walk.held, ['page']); assert.equal(s.state.trip, null); p.walk.free('page'); assert.deepEqual(p.walk.held, []); p.walk.dispose();
  p = hallPage({ at: p.walk.saved() }); assert.deepEqual(p.walk.saved(), p.walk.saved()); assert.ok(p.walk.hooks.room() >= 0.2999); p.walk.dispose();
});
test('a picture is only asked for when something moved', () => { const p = hallPage(); p.walk.hooks.manual(false); p.walk.update(0.016); assert.equal(p.walk.update(0.016), false); p.key('KeyW'); assert.equal(p.walk.update(0.05), true); p.key('KeyW', 'keyup'); for (let i = 0; i < 60; i++) p.walk.update(0.016); assert.equal(p.walk.update(0.016), false); assert.equal(p.walk.moving, false); p.walk.dispose(); });
test('two offers at a machine: E and the first button play, the second opens the project, once one stands there', async () => {
  const p = hallPage({ offers: (place) => (place.kind === 'game' ? [{ what: 'play', text: 'Play' }, { what: 'project', text: 'Open project' }] : [{ what: 'project', text: 'Open project' }]) }), place = hall.places.find((one) => one.kind === 'game');
  void p.walk.go(place.id, { cut: true }); assert.equal(p.part('walk-also').textContent, ''); p.walk.hooks.step(0.1); assert.equal(p.part('walk-also').hidden, false); p.part('walk-also').click(); await soon(); await soon(); assert.deepEqual([p.opened, p.wanted], [[place.id], ['project']]); p.walk.back(); p.walk.hooks.step(1);
  p.part('walk-do').click(); await soon(); p.walk.hooks.step(3.7); await soon(); await soon(); assert.equal(p.wanted.at(-1), 'play'); p.part('walk-also').click(); await soon(); assert.equal(p.wanted.length, 2, 'nothing opens over a play'); p.walk.dispose();
});
test('a game that is not ready offers its project and is only visited', async () => {
  const p = hallPage({ offers: () => [{ what: 'project', text: 'Open project' }] }), place = hall.places.find((one) => one.kind === 'game'); void p.walk.visit(place.id); await soon(); p.walk.hooks.step(3.7); await soon(); assert.deepEqual(p.opened, []); p.key('KeyE'); await soon(); await soon(); assert.deepEqual(p.wanted, ['project']); p.walk.dispose();
});
test('the hint: other words for keys and for thumbs, whatever the hands do on the page; it goes with the first steps, also if a play opens at that moment', async () => {
  const p = hallPage(), hint = p.part('walk-hint'), hand = (kind) => { const e = Object.assign(new Event('pointerdown'), { pointerType: kind }); page.dispatchEvent(e); }; assert.match(hint.textContent, /Walk.*Drag to look.*Click a machine/); hand('touch'); assert.match(hint.textContent, /Left thumb walks.*Right thumb looks.*Tap a machine/); assert.equal(p.part('walk-hud').dataset.kind, 'touch'); hand('mouse'); assert.match(hint.textContent, /Click a machine/);
  p.key('Tab', 'keydown', page, { key: 'Tab' }); assert.match(hint.textContent, /Walk and turn.*List of machines.*Play or open/); hand('mouse');
  p.walk.hooks.input({ forward: 1 }); p.walk.hooks.step(0.3); assert.ok(!hint.classList.contains('is-gone')); p.walk.hooks.step(0.6); assert.ok(hint.classList.contains('is-gone')); void p.walk.visit(hall.places[0].id); p.walk.hooks.input(null); await soon(); p.walk.hooks.step(3.7); await soon(); await soon(); assert.equal(p.opened.length, 1); hand('touch'); await new Promise((done) => setTimeout(done, 450)); assert.equal(hint.hidden, true); p.walk.back(); p.walk.hooks.step(0.5); p.walk.dispose();
});
test('the frame round the picture is there for Tab alone', () => {
  const p = hallPage(); assert.equal(p.surface.hasAttribute('data-tabbed'), false); p.key('Tab', 'keydown', page, { key: 'Tab' }); assert.equal(p.surface.hasAttribute('data-tabbed'), true); p.key('KeyW'); assert.equal(p.surface.hasAttribute('data-tabbed'), false); p.key('Tab', 'keydown', page, { key: 'Tab' }); page.dispatchEvent(Object.assign(new Event('pointerdown'), { pointerType: 'mouse' })); assert.equal(p.surface.hasAttribute('data-tabbed'), false); p.walk.dispose();
});
