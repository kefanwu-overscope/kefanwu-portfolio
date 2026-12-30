// The hands and the map of the walking, without a browser: play/20270119/walk/walk-input.js on a page made of a few stand-ins, and the names on the map.
// Real fingers, mouse and keys in Chrome: walk-browser.cjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readHall } from '../../play/20270119/walk/walk-hall.js';
import { chart, placeNames } from '../../play/20270119/walk/walk-map.js';
import { FEEL, createWalkInput, isStickSide, stickWish, swipeGain } from '../../play/20270119/walk/walk-input.js';

const hall = readHall(JSON.parse(readFileSync(process.env.WALK_LAYOUT || new URL('../studio-play-20270119/hall/layout.json', import.meta.url), 'utf8')));
const near = (a, b, most = 1e-9) => assert.ok(Math.abs(a - b) <= most, `${a} is not within ${most} of ${b}`);
class Part extends EventTarget { constructor() { super(); const names = new Set(); this.style = {}; this.classList = { add: (...n) => n.forEach((x) => names.add(x)), remove: (...n) => n.forEach((x) => names.delete(x)), toggle: (n, on) => (on ? names.add(n) : names.delete(n)), contains: (n) => names.has(n) }; } setAttribute() {} removeAttribute() {} append() {} remove() {} focus() {} setPointerCapture() {} closest() { return null; } set innerHTML(v) { this.firstChild = new Part(); } getBoundingClientRect() { return { left: 0, top: 0, width: this.width, height: this.height }; } }
function page({ width = 390, height = 844, refuse = false } = {}) {
  const window = new EventTarget(), document = new EventTarget(), surface = Object.assign(new Part(), { width, height }), heard = [], ring = new Part(); Object.assign(document, { body: new Part(), createElement: () => ring, hidden: false, pointerLockElement: null });
  surface.requestPointerLock = () => { if (refuse) return Promise.reject(new Error('not now')); document.pointerLockElement = surface; document.dispatchEvent(new Event('pointerlockchange')); return Promise.resolve(); }; document.exitPointerLock = () => { document.pointerLockElement = null; document.dispatchEvent(new Event('pointerlockchange')); };
  Object.assign(globalThis, { window, document }); if (!globalThis.navigator) globalThis.navigator = {};
  let machine = true; const input = createWalkInput({ surface, root: document.body, onTap: (x, y, how) => { heard.push([how, x, y]); return machine; }, onAct: () => heard.push('act'), onMap: () => heard.push('map'), onCaught: (yes) => heard.push(yes ? 'caught' : 'freed') });
  const send = (target, type, detail) => { const event = Object.assign(new Event(type, { cancelable: true }), {}); for (const [name, value] of Object.entries(detail)) Object.defineProperty(event, name, { value }); target.dispatchEvent(event); return event; };
  let time = 0; return { input, heard, ring, document, window, empty: () => { machine = false; }, wait: (ms) => { time += ms; },
    finger: (id, type, x, y, kind = 'touch') => send(surface, `pointer${type}`, { pointerId: id, pointerType: kind, clientX: x, clientY: y, button: 0, timeStamp: time }), key: (code, type = 'keydown', more = {}) => send(window, type, { code, target: more.target || surface, repeat: false, ctrlKey: !!more.ctrl, metaKey: false, altKey: false }), mouse: (movementX, movementY) => send(document, 'mousemove', { movementX, movementY }), send };
}

test('two thumbs at once: the left one walks, the right one looks, neither disturbs the other, and a third finger does nothing', () => {
  const p = page(); p.finger(1, 'down', 90, 640); assert.ok(p.ring.classList.contains('is-on')); assert.equal(p.ring.style.left, '90px'); p.finger(2, 'down', 300, 500); p.finger(3, 'down', 330, 300); p.wait(16);
  p.finger(1, 'move', 90, 588); p.finger(2, 'move', 290, 500); p.finger(2, 'move', 250, 480); p.finger(3, 'move', 100, 100); let now = p.input.take(1 / 60); near(now.forward, 1); near(now.side, 0); assert.equal(now.fast, 0); assert.ok(now.turn > 0.15, 'to the left is plus'); assert.ok(now.up > 0.05); now = p.input.take(1 / 60); assert.equal(now.turn, 0, 'looked once'); near(now.forward, 1);
  p.finger(2, 'up', 250, 480); near(p.input.take(1 / 60).forward, 1); p.finger(1, 'up', 90, 588); now = p.input.take(1 / 60); assert.deepEqual([now.forward, now.side], [0, 0]); assert.ok(!p.ring.classList.contains('is-on')); assert.deepEqual(p.heard, []); p.input.dispose();
});
test('a tap points at a machine on either side of the phone; a long or a moving touch does not', () => {
  const p = page(); p.finger(1, 'down', 80, 700); p.wait(120); p.finger(1, 'up', 83, 702); p.finger(1, 'down', 300, 300); p.wait(120); p.finger(1, 'up', 300, 300); assert.deepEqual(p.heard, [['touch', 83, 702], ['touch', 300, 300]]); p.finger(1, 'down', 300, 300); p.wait(900); p.finger(1, 'up', 300, 300); p.finger(1, 'down', 300, 300); p.wait(50); p.finger(1, 'move', 340, 300); p.finger(1, 'up', 340, 300); p.finger(1, 'down', 300, 300); p.finger(1, 'cancel', 300, 300); assert.equal(p.heard.length, 2); p.input.dispose();
});
test('the stick: nothing for a resting thumb, full at its rim, faster past it, and it comes after a thumb that wanders', () => {
  assert.deepEqual(stickWish(3, 3), { forward: 0, side: 0, fast: 0 }); near(stickWish(0, -FEEL.stick).forward, 1); near(stickWish(FEEL.stick * 3, 0).side, 1); assert.equal(stickWish(0, -FEEL.stick * 1.3).fast, 0); assert.equal(stickWish(0, -FEEL.stick * 1.75).fast, 1); const half = stickWish(0, (FEEL.stick + FEEL.dead) / 2); near(half.forward, -0.5);
  const p = page(); p.finger(1, 'down', 90, 700); p.finger(1, 'move', 90, 400); assert.equal(p.input.take(0).fast, 1); p.finger(1, 'move', 90, 400 + FEEL.follow * FEEL.stick); assert.equal(p.input.take(0).forward, 0, 'back to its middle without the whole way'); p.input.dispose();
  for (const [w, h] of [[390, 844], [844, 390], [768, 1024], [320, 568]]) { assert.ok(isStickSide(w * 0.2, h * 0.8, w, h)); assert.ok(!isStickSide(w * 0.8, h * 0.8, w, h)); assert.ok(!isStickSide(w * 0.2, h * 0.1, w, h)); }
  assert.equal(swipeGain(100), 1); near(swipeGain(9000), 1 + FEEL.quick);
});
test('keys: together, against each other, let go by a blur; Shift; arrows turn, and step sideways with the mouse caught; fields and shortcuts keep theirs', () => {
  const p = page({ width: 1440, height: 900 }); p.key('KeyW'); p.key('KeyD'); p.key('ShiftLeft'); let now = p.input.take(0.016); assert.deepEqual([now.forward, now.side, now.fast], [1, 1, 1]); p.key('KeyS'); assert.equal(p.input.take(0.016).forward, 0); p.window.dispatchEvent(new Event('blur')); now = p.input.take(0.016); assert.deepEqual([now.forward, now.side, now.fast], [0, 0, 0]);
  p.key('ArrowLeft'); let turned = 0; for (let i = 0; i < 60; i++) turned += p.input.take(1 / 60).turn; assert.ok(turned > 1.9 && turned < 2.2, `${turned}`); p.key('ArrowLeft', 'keyup'); for (let i = 0; i < 60; i++) p.input.take(1 / 60); assert.equal(p.input.take(1 / 60).turn, 0);
  p.input.capture(); p.key('ArrowRight'); now = p.input.take(0.016); assert.equal(now.side, 1); assert.equal(now.turn, 0); p.key('ArrowRight', 'keyup');
  p.key('KeyW', 'keydown', { ctrl: true }); p.key('KeyW', 'keydown', { target: { closest: (what) => (what.startsWith('input') ? {} : null) } }); assert.equal(p.input.take(0.016).forward, 0); p.heard.length = 0; p.key('KeyE'); p.key('KeyM'); p.key('Enter', 'keydown', { target: { closest: (what) => (what.startsWith('button') ? {} : null) } }); p.key('Enter'); assert.deepEqual(p.heard, ['act', 'map', 'act']); assert.ok(!p.key('Escape').defaultPrevented); p.input.dispose();
});
test('the mouse: a click on nothing catches it, on a machine it does not; caught it looks by the pixel, a wild jump is left out; dragging looks too', async () => {
  const p = page({ width: 1440, height: 900 }); p.finger(1, 'down', 500, 400, 'mouse'); p.finger(1, 'up', 501, 400, 'mouse'); assert.deepEqual(p.heard, [['mouse', 501, 400]]); assert.equal(p.input.caught, false); p.empty(); p.finger(1, 'down', 500, 400, 'mouse'); p.finger(1, 'up', 500, 400, 'mouse'); assert.equal(p.input.caught, true);
  p.mouse(100, 0); let now = p.input.take(0.016); near(now.turn, -100 * FEEL.mouse); p.input.take(0.016); p.mouse(3, 0); p.input.take(0.016); p.mouse(-720, 380); now = p.input.take(0.016); assert.deepEqual([now.turn, now.up], [0, 0]); p.mouse(-40, 0); assert.ok(p.input.take(0.016).turn > 0); p.heard.length = 0; p.finger(1, 'down', 0, 0, 'mouse'); assert.deepEqual(p.heard, [['caught', 0, 0]]);
  await p.input.release(); assert.equal(p.input.caught, false); p.heard.length = 0; p.finger(1, 'down', 500, 400, 'mouse'); p.finger(1, 'move', 510, 400, 'mouse'); p.finger(1, 'move', 610, 400, 'mouse'); near(p.input.take(0.016).turn, -100 * FEEL.drag); p.finger(1, 'up', 610, 400, 'mouse'); assert.deepEqual(p.heard, []); p.input.dispose();
  const no = page({ refuse: true }); no.empty(); no.finger(1, 'down', 500, 400, 'mouse'); no.finger(1, 'up', 500, 400, 'mouse'); await new Promise((done) => setTimeout(done, 5)); assert.equal(no.input.caught, false); no.input.dispose();
});
test('switched off it lets go of everything, frees the mouse, and wishes nothing', () => {
  const p = page(); p.input.capture(); p.key('KeyW'); p.finger(1, 'down', 90, 700); p.finger(1, 'move', 90, 600); p.input.enable(false); assert.equal(p.input.caught, false); assert.deepEqual(p.input.take(0.016), { forward: 0, side: 0, fast: 0, turn: 0, up: 0 }); p.key('KeyW'); p.finger(2, 'down', 90, 700); p.input.enable(true); assert.equal(p.input.take(0.016).forward, 0); p.input.capture(); assert.equal(p.input.caught, true); p.input.dispose();
});
test('the map: at every size it opens in, every game has its name, 15 pixels high, inside the picture, none over another', () => {
  for (const width of [270, 300, 340, 366, 440, 520, 580]) {
    const map = chart(hall, width), names = placeNames(hall.places, map), games = hall.places.filter((p) => p.kind === 'game'); for (const game of games) assert.ok(names.some((one) => one.id === game.id), `${game.id} has no name at ${width}`);
    for (const { id, box } of names) { assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.w <= map.width && box.y + box.h <= map.height, `${id} at ${width}`); const place = hall.places.find((p) => p.id === id), [x, y] = map.at(place.middle.x, place.middle.y); assert.ok(Math.hypot(box.x + box.w / 2 - x, box.y + box.h / 2 - y) < 60, `${id} is ${Math.hypot(box.x + box.w / 2 - x, box.y + box.h / 2 - y)} away at ${width}`); }
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) { const a = names[i].box, b = names[j].box; assert.ok(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) <= 0 || Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) <= 1, `${names[i].id} over ${names[j].id} at ${width}`); }
  }
  const map = chart(hall, 300), [, low] = map.at(hall.start.x, hall.start.y), [, high] = map.at(hall.start.x, hall.start.y + 5); assert.ok(low > high, 'the entrance is at the bottom');
});
