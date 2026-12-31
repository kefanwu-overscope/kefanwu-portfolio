// The hall's sound by its rules (play/20270203/hall/hall-sound.js) and by the page's files. In Chrome: hall-sound-browser.cjs
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
import { createSense, createGlide, NEAR, FAR, LEVEL, BACK, PITCHES } from '../../play/20270203/hall/hall-sound.js'; import { MUSIC } from '../../play/20270203/names.js'; import { createPlayGate, PLAYS } from '../../play/20270203/shell.js';
import { readHall } from '../../play/20270203/walk/walk-hall.js'; import { room } from '../../play/20270203/walk/walk-core.js';
const ROOT = new URL('../../', import.meta.url), text = (f) => fs.readFileSync(fileURLToPath(new URL(f, ROOT)), 'utf8'), places = [{ middle: { x: 0, y: 0 } }, { middle: { x: 9, y: 0 } }], DT = 1 / 60;
const walk = (sense, seconds, where) => { let turns = 0, was = sense.near; for (let i = 0; i < seconds * 60; i++) { const now = sense.update(DT, where(i * DT)); if (now !== was) turns++; was = now; } return turns; };
test('with a machine from 2.5 m, away from it from 3 m', () => {
  const s = createSense(places); walk(s, 2, () => ({ x: NEAR + 0.05, y: 0 })); assert.equal(s.near, false); walk(s, 0.4, () => ({ x: NEAR - 0.05, y: 0 })); assert.equal(s.near, true); walk(s, 3, () => ({ x: FAR - 0.05, y: 0 })); assert.equal(s.near, true); walk(s, 1, () => ({ x: 4.5, y: 0 })); assert.equal(s.near, false);
});
test('no going up and down at the border, nor for a passer-by who only touches it', () => {
  const s = createSense(places); assert.ok(walk(s, 30, (t) => ({ x: 2.5 + 0.3 * Math.sin(t * 5), y: 0 })) <= 1); const p = createSense(places); assert.equal(walk(p, 8, (t) => ({ x: -6 + 1.6 * t, y: 2.49 })), 0);
});
test('in the seat of a machine one is with it at once, whatever the metres say', () => { const s = createSense([]); assert.equal(s.update(DT, { x: 0, y: 0, seat: { id: 'cone-rush' } }), true); });
test('in the real hall there is room for the whole piece: more than half of the floor, the door and the ways', () => {
  const hall = readHall(JSON.parse(text('tools/studio-play-20270119/hall/layout.json'))), games = hall.places.filter((p) => p.kind === 'game'); let all = 0, far = 0; assert.equal(games.length, 14);
  for (let x = hall.box.x0; x < hall.box.x1; x += 0.2) for (let y = hall.box.y0; y < hall.box.y1; y += 0.2) { if (!(room(hall, x, y) >= 0.3)) continue; all++; const s = createSense(games); if (!walk(s, 1, () => ({ x, y }))) far++; } assert.ok(far / all > 0.55, `${far / all}`); assert.ok(!walk(createSense(games), 1, () => hall.start));
  for (const p of games) assert.ok(Math.hypot(p.stand.x - p.middle.x, p.stand.y - p.middle.y) < NEAR, p.id);
});
test('a glide goes on from where it is, without a step, however often it is turned round', () => {
  globalThis.GainNode = class { constructor(c, { gain }) { this.gain = { value: gain, told: [], cancelScheduledValues() {}, setValueAtTime(v, t) { this.told.push([v, t]); }, linearRampToValueAtTime(v, t) { this.told.push([v, t]); } }; } };
  const c = { currentTime: 0 }, g = createGlide(c, 0); g.go(1, 2, 0.6); c.currentTime = 0.5; assert.equal(g.value, 0); c.currentTime = 1.6; assert.ok(Math.abs(g.value - 0.5) < 1e-9); g.go(0, 0.5); assert.ok(Math.abs(g.node.gain.told.at(-2)[0] - 0.5) < 1e-9); c.currentTime = 1.85; assert.ok(Math.abs(g.value - 0.25) < 1e-9); g.go(1, 1); assert.ok(Math.abs(g.value - 0.25) < 1e-9); c.currentTime = 9; assert.equal(g.value, 1); delete globalThis.GainNode;
});
test('6 dB under the music of the quieter games, 6 dB less beside a machine', () => {
  const hall = -17.6 + 20 * Math.log10(LEVEL), games = ['steering', 'pool'].map((key) => -15.9 + 20 * Math.log10(MUSIC[key].level)); for (const one of games) assert.ok(one - hall > 5.2 && one - hall < 6.5, `${one - hall}`); assert.equal(BACK, 0.5); // (LUFS of the files: music/README.md, hall-music.md)
});
test('the machines call in the key of the piece (D major), within a quarter of a semitone', () => { for (const rate of PITCHES) for (const bell of [1175, 1568]) { const tone = 69 + 12 * Math.log2(bell * rate / 440), near = Math.round(tone); assert.ok(Math.abs(tone - near) < 0.25 && [2, 4, 6, 7, 9, 11, 1].includes(near % 12), `${bell} x ${rate.toFixed(3)}`); } });
// the small script in the page's head
const head = (search, kept, hash = '') => { const code = text('experience.html').match(/<script>\s*(\(function \(html\)[\s\S]*?)<\/script>/)[1], heard = {}, html = { dataset: {} }, document = { documentElement: html, addEventListener: (type, f) => { heard[type] = f; }, dispatchEvent: (e) => { html.told = e.type; } }; let clocks = 0;
  const window = { AudioContext: class { constructor() { clocks++; } resume() {} } }; vm.runInNewContext(code, { document, window, location: { search, hash }, URLSearchParams, Event: class { constructor(type) { this.type = type; } }, localStorage: { getItem: () => { if (kept === Error) throw new Error('no storage'); return kept; } } }); return { html, press: (as) => heard.click({ target: { closest: () => (as ? { dataset: { enterAs: as } } : null) } }), asks: () => 'click' in heard, get clocks() { return clocks; } }; };
test('the entrance asks once: not who has chosen, nor who comes by the address of a game or a project, or back', () => {
  assert.ok(head('', null).asks()); assert.ok(head('', Error).asks()); for (const kept of ['on', 'off']) assert.ok(!head('', kept).asks()); for (const q of ['?play=steering', '?project=aura', '?return=project']) assert.ok(!head(q, null).asks(), q); assert.ok(!head('', null, '#aura').asks());
});
test('a press at the entrance is kept, even before the page\'s script is there; the sound\'s clock is made in it, and only for "with sound"', () => {
  const a = head('', null); a.press(null); assert.equal(a.html.dataset.enter, ''); a.press('muted'); assert.equal(a.html.dataset.enter, 'muted'); assert.equal(a.clocks, 0); a.press('sound'); a.press('sound'); assert.equal(a.html.dataset.enter, 'sound'); assert.equal(a.clocks, 1); assert.equal(a.html.told, 'arcade-enter');
  const page = text('experience.html'), two = [...page.matchAll(/<button type="button" data-enter-as="(\w+)">([^<]+)</g)].map((m) => [m[1], m[2]]); assert.deepEqual(two, [['sound', 'Enter with sound'], ['muted', 'Enter muted']]);
});
test('muted means muted: a game about sound is silent for who has said so, and sounds as before for who has not chosen', async () => {
  const ran = async (key, sound) => { let got; globalThis.AudioContext = class { resume() { return Promise.resolve(); } close() { return Promise.resolve(); } }; const gate = createPlayGate({ sound }, { load: async () => ({ createFrame: () => ({ phase: 'idle', open: async (play, { context }) => { got = !!context; return true; } }) }) }); await gate.open(key); delete globalThis.AudioContext; return got; };
  const guitars = PLAYS.filter((p) => p.sound === 'on').map((p) => p.key); assert.deepEqual(guitars, ['telecaster', 'education']);
  for (const key of guitars) { assert.equal(await ran(key, { on: () => false, chosen: () => false }), true); assert.equal(await ran(key, { on: () => false, chosen: () => true }), false); assert.equal(await ran(key, { on: () => true, chosen: () => true }), true); assert.equal(await ran(key, undefined), true); }
  assert.equal(await ran('steering', { on: () => false, chosen: () => false }), false); assert.equal(await ran('steering', { on: () => true, chosen: () => true }), true);
});
