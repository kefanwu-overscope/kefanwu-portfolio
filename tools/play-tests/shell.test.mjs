// What the plays stand on, without a browser: the list, the door, the runner, the input, the sound, the framing, and that the
// model loader names the site's own modules and files that exist.   node --test tools/play-tests/shell.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PLAYS, createPlayGate, findPlay, playOfExhibit, playOfProp, readyPlays, requestedPlay } from '../../play/20270204/shell.js';
import { createRunner, between, MOST_SECONDS } from '../../play/20270204/runner.js';
import { createInput, drag } from '../../play/20270204/input.js';
import { createAudio, CUES } from '../../play/20270204/audio.js';
import { lettering } from '../../play/20270204/signs.js';
import { COLORS, NAMES, nameOf } from '../../play/20270204/names.js';
import { loadLook } from '../../play/20270204/hud.js';
import { spawnSync } from 'node:child_process';
import { playNames, siteModules } from './labels.mjs';
import * as example from '../studio-play-20270119/example/example-core.js';

const root = fileURLToPath(new URL('../../', import.meta.url)), at = (path) => root + path, text = (path) => readFileSync(at(path), 'utf8');
const RUNTIME = readdirSync(at('play/20270204')).filter((name) => /\.(js|css)$/.test(name));
const STATIC = /^\s*(?:import|export)\s[^;]*?\bfrom\s*["']([^"']+)["']|^\s*import\s*["']([^"']+)["']/gm;

/* ---------- the list ---------- */
test('the registry names seventeen plays, each complete', () => {
  assert.deepEqual(PLAYS.map((play) => play.key), ['steering', 'brakeSim', 'pool', 'seat', 'weld', 'carbonSeat', 'telecaster', 'education', 'scanner', 'lineFollower', 'vineRobot', 'materialTest', 'ftc', 'javelin', 'aura', 'jacket', 'drive']);
  const projects = text('project-data.js');
  for (const play of PLAYS) {
    assert.ok(Object.isFrozen(play) && ['room', 'stage'].includes(play.kind) && ['studio', 'on'].includes(play.sound), play.key);
    assert.ok(!!play.exhibit !== !!play.prop, `${play.key}: an exhibit or a prop`);
    assert.ok(play.line.split(/\s+/).length <= 14, `${play.key}: ${play.line}`);
    assert.ok(play.title.length <= 24 && /^[\x20-\x7e]+$/.test(play.title + play.line), play.key); assert.ok(/^[A-Z0-9 .'!-]{1,18}$/.test(play.sign), `${play.key}: ${play.sign}`);
    assert.match(projects, new RegExp(`\\b${play.project}\\b["']?\\s*:`), play.project);
  }
  assert.deepEqual(PLAYS.filter((play) => play.sound === 'on').map((play) => play.key), ['telecaster', 'education']);
  assert.equal(playOfExhibit('pool').key, 'pool'); assert.equal(playOfProp('weldingCart').key, 'weld'); assert.equal(playOfExhibit('aura').key, 'aura'); assert.equal(playOfExhibit('ansysCfd'), null);
  assert.equal(requestedPlay('?play=pool&x=1'), 'pool'); assert.equal(requestedPlay('?play=__proto__'), null); assert.equal(requestedPlay(''), null);
});
test('only a play whose files are here is marked ready, and the room knows no other', () => {
  for (const play of PLAYS) { assert.equal(typeof play.ready, 'boolean', play.key); if (play.ready) { assert.equal(play.module, undefined, play.key); assert.ok(existsSync(at(`play/20270204/${play.key}.js`)), `${play.key}: ready, but its file is missing`); } }
  assert.deepEqual(readyPlays(), PLAYS.filter((play) => play.ready));
  const list = readyPlays([{ key: 'pool', exhibit: 'pool', ready: true }, { key: 'weld', prop: 'weldingCart', ready: false }]);
  assert.deepEqual(list.map((play) => play.key), ['pool']); assert.equal(playOfExhibit('pool', list).key, 'pool'); assert.equal(playOfProp('weldingCart', list), null);
  assert.equal(requestedPlay('?play=pool', list), 'pool'); assert.equal(requestedPlay('?play=weld', list), null);
  const page = text('arcade-20270122.js'); assert.match(page, /if \(!game\?\.ready \|\|/, 'the page opens no other'); assert.doesNotMatch(page.replace(/import\(/g, ''), /from '\.\/play\/20270204\/(?!shell\.js|hall\/|walk\/)/, 'the frame comes after the first picture');
});
test('what loads with the room imports nothing and stays small', () => {
  const source = text('play/20270204/shell.js');
  assert.deepEqual([...source.matchAll(STATIC)], []);
  assert.ok(statSync(at('play/20270204/shell.js')).size < 9600);
});
test('no Chinese character and no address outside the site in what is shipped', () => {
  for (const name of RUNTIME) { const source = text(`play/20270204/${name}`); assert.doesNotMatch(source, /[\u3400-\u9fff]/, name); assert.doesNotMatch(source, /https?:\/\/(?!www\.w3\.org)/, name); }
});

/* ---------- the interface ---------- */
test('every game has its name in two lines, a sentence, one of five colours, and the words of its sign', () => {
  assert.deepEqual(Object.keys(NAMES).sort(), PLAYS.map((play) => play.key).sort());
  const light = (hex) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  for (const { color, on } of Object.values(COLORS)) { const [a, b] = [light(color), light(on)].sort((x, y) => y - x); assert.ok((a + 0.05) / (b + 0.05) >= 4.5, `${on} on ${color}`); }
  for (const play of PLAYS) {
    const own = nameOf(play.key, play.title, play.line); assert.equal(own.lines.length, 2, play.key); assert.equal(own.lines.join(' '), play.sign, play.key);
    assert.ok(own.about.split(/\s+/).length <= 14 && /^[\x20-\x7e]+$/.test(own.about), `${play.key}: ${own.about}`); assert.ok(Object.values(COLORS).includes(own.accent), play.key);
    if (own.needs !== 'race') continue; assert.ok(own.dial && own.thumbs.length, `${play.key}: a race has a dial and something for a thumb`); if (own.thumbs.includes('lever')) assert.ok(own.lever.up && own.lever.down, play.key);
  }
  const strange = nameOf('new', 'A Game Nobody Knows', 'Play it.'); assert.equal(strange.lines.join(' '), 'A GAME NOBODY KNOWS'); assert.equal(strange.about, 'Play it.');
});
test('3-2-1 and GO have a place in every game and every window, and one that stands inside it', () => {
  const windows = { wide: [[1440, 900], [1024, 768], [1920, 1080]], tall: [[390, 844], [320, 568], [768, 1024]], low: [[844, 390], [667, 375], [568, 320]] };
  for (const { key } of [...PLAYS, { key: 'example' }]) for (const [layout, list] of Object.entries(windows)) {
    const place = nameOf(key).count[layout]; assert.equal(place?.length, 3, `${key} ${layout}`); assert.ok(place.every((n) => Number.isFinite(n) && n > 0) && place[2] >= 60 && place[2] <= 260, `${key} ${layout}: ${place}`);
    for (const [w, h] of list) { const unit = layout === 'wide' ? Math.min(w / 1440, h / 900) : 1, at = (n, whole) => (n <= 1 ? n * whole : n * unit), x = at(place[0], w), y = at(place[1], h), half = place[2] * unit * 0.36; // (a figure is about 0.72 of its size high)
      assert.ok(x > half * 0.8 && x < w - half * 0.8 && y > half * 0.9 && y < h - half, `${key} ${layout} ${w}x${h}: ${place}`); }
  }
  for (const { key } of PLAYS) { const { tight } = nameOf(key).count; if (tight) assert.ok(tight[0] > 0.2 && tight[0] < 0.85 && tight[1] > 70 && tight[1] < 180 && tight[2] >= 60 && tight[2] <= 120, `${key}: ${tight}`); }
  assert.match(text('play/20270204/look-a.js'), /if \(G\.first === 'time'\) spot = /, 'a time is too wide for a count beside it');
  assert.notDeepEqual(nameOf('carbonSeat').count.wide, nameOf('scanner').count.wide); assert.deepEqual(nameOf('drive').count, nameOf('steering').count);
});
test('the interface of a game is about 160 KB at most, and one more for the switch and the table of the music, and its style is what its source says', () => {
  const weigh = (list) => list.reduce((sum, name) => sum + statSync(at(`play/20270204/${name}`)).size, 0), A = ['hud.js', 'names.js', 'hud.css', 'look-a.js', 'look-a.css'], HANDS = ['hud-controls.js', 'look-a-play.js', 'look-a-play.css'], RACE = ['race-hud.js', 'look-a-map.js', 'race-hud.css'];
  for (const play of PLAYS) {
    const { needs, hands, kind, skin } = nameOf(play.key), files = skin ? ['hud.js', 'names.js', 'hud.css', skin, skin.replace('.js', '.css')] : needs === 'race' ? [...A, ...RACE] : [...A, ...HANDS, ...(kind === 'line' ? ['look-a-map.js'] : [])];
    assert.ok(weigh(files) <= 162 * 1024, `${play.key}: ${weigh(files)} bytes`); // (raised from 150 on 29 December: what thirteen games had each written for themselves stands here once) if (hands) assert.ok(['steering', 'brakeSim'].includes(play.key), `${play.key}: \`hands\` is for the two races that still have controls of the old frame`);
  }
  const built = spawnSync(process.execPath, [at('tools/studio-play-20270119/look/units.cjs'), '--check'], { encoding: 'utf8' }); assert.equal(built.status, 0, built.stdout + built.stderr);
  for (const name of RUNTIME.filter((one) => /^(hud|look-a|race-hud|names)/.test(one))) assert.doesNotMatch(text(`play/20270204/${name}`), /violet|purple|setInterval/, name);
});
test('a game that draws its own interface (look: race) gets nothing of the frame\'s, and finds the race parts where it knows them', async () => {
  const drive = findPlay('drive'); assert.equal(drive.look, 'race'); assert.equal((await loadLook(drive)).own, true); // (no import and no style sheet: there is no page here to put one in)
  const race = await import('../../play/20270204/race-hud.js'); assert.equal(typeof race.createRaceHud, 'function'); assert.deepEqual(Object.keys(race.RACE_GAMES), ['steering', 'brakeSim', 'drive', 'javelin', 'jacket']);
  for (const [key, game] of Object.entries(race.RACE_GAMES)) assert.ok(Array.isArray(game.name) && game.about && game.accent && game.dial && game.thumbs, key);
  const parts = ['look-a.js', 'look-a-map.js', 'race-hud.js'].map((name) => text(`play/20270204/${name}`)).join('\n');
  for (const word of ['start', 'pressed', 'sweep', 'free', 'focus', 'race', 'drop', 'freeze', 'call', 'pause', 'plan', 'result', 'speed', 'pedals', 'steer', 'lap', 'clock', 'place', 'tags', 'chips', 'skill', 'bank', 'say', 'tick', 'dispose', 'layout', 'gauge', 'lever', 'port', 'map']) assert.match(parts, new RegExp(`(?:^|[\\s{,.])(?:get )?${word}(?:\\(|:| =|,)`, 'm'), word);
  const frame = text('play/20270204/frame.js'); assert.match(frame, /call\(s, 'press', s\.phase\)/, 'a play may take Enter and Space on a standing screen');
});

/* ---------- the door ---------- */
test('the door fetches the frame once, and says so to the room when it cannot', async () => {
  const seen = [], host = { sound: { on: () => false }, unavailable: (play) => seen.push(play.key) };
  let loads = 0, phase = 'idle', key = null;
  const load = async () => { loads++; if (loads === 1) throw new Error('offline'); return { createFrame: () => ({ get phase() { return phase; }, get key() { return key; }, hooks: { key: 'x' }, async open(play) { key = play.key; phase = 'running'; return true; }, async close() { phase = 'idle'; } }) }; };
  const gate = createPlayGate(() => host, { load }), warn = console.warn; console.warn = () => {};
  assert.equal(gate.hooks.phase, 'idle'); assert.equal(await gate.open('nothing'), false);
  assert.equal(await gate.open('pool'), false); console.warn = warn; assert.deepEqual(seen, ['pool']);
  assert.equal(await gate.open('pool'), true); assert.ok(gate.active); assert.equal(await gate.open('pool'), false, 'open already');
  await gate.close(); assert.ok(!gate.active); assert.equal(await gate.open('weld'), true); assert.equal(loads, 2);
});
test('of two quick clicks one play opens', async () => {
  const opened = []; let let_in; const wait = new Promise((resolve) => { let_in = resolve; });
  const gate = createPlayGate({}, { load: async () => { await wait; return { createFrame: () => ({ phase: 'idle', hooks: {}, open: async (play) => { opened.push(play.key); return true; } }) }; } });
  const first = gate.open('pool'), second = gate.open('weld'); let_in();
  // the second is refused while the first is on its way
  assert.deepEqual([await first, await second].filter(Boolean).length, 1); assert.equal(opened.length, 1);
});

test('a wish can be taken back while the frame is still on its way', async () => {
  const opened = [], failed = []; let arrive, wait = new Promise((resolve) => { arrive = resolve; }), fail = false;
  const gate = createPlayGate({ unavailable: (play) => failed.push(play.key) }, { load: async () => { await wait; if (fail) throw new Error('offline'); return { createFrame: () => ({ phase: 'idle', hooks: {}, open: async (play) => { opened.push(play.key); return true; } }) }; } });
  const first = gate.open('pool'); assert.ok(gate.waiting); assert.ok(!gate.fetched); await gate.close(); assert.ok(!gate.waiting);
  const second = gate.open('weld'); arrive(); assert.deepEqual([await first, await second], [false, true]); assert.deepEqual(opened, ['weld']); assert.ok(gate.fetched);
  // nor does a failure then open a project nobody asks for any more
  fail = true; wait = new Promise((resolve) => { arrive = resolve; }); const warn = console.warn; console.warn = () => {};
  const other = createPlayGate({ unavailable: (play) => failed.push(play.key) }, { load: async () => { await wait; throw new Error('offline'); } }), lost = other.open('pool'); await other.close(); arrive(); assert.equal(await lost, false); console.warn = warn; assert.deepEqual(failed, []);
});

/* ---------- the runner ---------- */
const counter = { STEP: 0.01, create: ({ options }) => ({ x: 0, a: options.a ?? 0, presses: 0 }), step(s, input) { s.x += 1; s.a += input.turn || 0; if (input.hit) s.presses++; }, result: (s) => (s.x >= 1000 ? { ok: true } : null) };
test('the runner steps at its own rate whatever the screen does', () => {
  for (const rate of [30, 60, 75, 144, 240]) { const run = createRunner({ core: counter }); for (let i = 0; i < rate * 2; i++) run.advance(1 / rate); assert.ok(Math.abs(run.steps - 200) <= 1, `${rate}: ${run.steps}`); }
  const run = createRunner({ core: counter }); run.advance(5); assert.equal(run.steps, Math.round(MOST_SECONDS / 0.01)); assert.ok(Math.abs(run.late - (5 - MOST_SECONDS)) < 1e-9);
  run.advance(-1); assert.equal(run.steps, 10);
});
test('the drawing lies between the last two steps, and angles turn the short way', () => {
  const run = createRunner({ core: counter, view: (s) => [s.x, s.a], angles: [1], options: { a: 3.1 } });
  run.advance(0.025, () => ({ turn: 0.1 })); assert.equal(run.steps, 2);
  assert.ok(Math.abs(run.view[0] - 1.5) < 1e-6);
  assert.ok(Math.abs(between(3.1, -3.1, 0.5, true) - Math.PI) < 1e-9 || Math.abs(between(3.1, -3.1, 0.5, true) + Math.PI) < 1e-9);
  run.cut(); assert.equal(run.view[0], 2);
});
test('a press counts in one step only', () => {
  let presses = 1; const run = createRunner({ core: counter }), read = () => ({ hit: presses ? !!presses-- : false });
  run.advance(0.05, read); assert.equal(run.state.presses, 1);
});
test('the runner stops at the result, or runs on when told to, and resets', () => {
  const still = createRunner({ core: counter }); still.step(2000); assert.equal(still.steps, 1000); assert.deepEqual(still.result, { ok: true });
  const on = createRunner({ core: counter, runOn: true }); on.step(1200); assert.equal(on.steps, 1200); on.reset({ seed: 3 }); assert.equal(on.steps, 0); assert.equal(on.result, null); assert.equal(on.seed, 3);
});
test('what happens in the rules is heard once, however many steps a frame takes', () => {
  // a core that empties its list in every step
  const each = { ...counter, create: () => ({ x: 0, events: [] }), step(s) { s.x++; s.events.length = 0; if (s.x % 3 === 0) s.events.push({ type: 'third', x: s.x }); } };
  let run = createRunner({ core: each }); run.advance(0.1); assert.deepEqual(run.take().map((one) => one.x), [3, 6, 9]); assert.deepEqual(run.take(), []); run.advance(0.02); assert.deepEqual(run.take().map((one) => one.x), [12]);
  // one that keeps the last few and numbers them
  const kept = { ...counter, create: () => ({ x: 0, n: 0, events: [] }), step(s) { s.x++; if (s.x % 2) return; s.events.push({ n: ++s.n, kind: 'even' }); if (s.events.length > 3) s.events.shift(); } };
  run = createRunner({ core: kept }); run.advance(0.05); run.advance(0.05); assert.deepEqual(run.take().map((one) => one.n), [1, 2, 3, 4, 5]); run.advance(0.05); assert.deepEqual(run.take().map((one) => one.n), [6, 7]); run.reset(); run.advance(0.05); assert.deepEqual(run.take().map((one) => one.n), [1, 2]);
  run = createRunner({ core: counter }); run.advance(0.1); assert.deepEqual(run.take(), [], 'a core without events');
});
test('the sign has every letter the list needs, and leaves out what it does not know', () => {
  for (const play of PLAYS) assert.equal(lettering(play.sign).match(/<path/g).length, play.sign.replaceAll(' ', '').length, play.sign);
  assert.equal(lettering('New best').match(/<path/g).length, 7); assert.equal(lettering('A\u00e9?B').match(/<path/g).length, 2); assert.doesNotMatch(lettering('0123456789'), /NaN|undefined/);
});
test('the example core is solved by its bot, alike each time, and not by doing nothing', () => {
  const play = (bot, seed) => { const run = createRunner({ core: example, seed }), think = bot === null ? () => ({}) : example.bot(bot); while (!run.result) run.step(1, think); return run; };
  assert.ok(play(1, 4).result.ok); assert.ok(!play(null, 4).result.ok);
  { const { result, state } = play(1, 4); assert.ok(Number.isInteger(result.score) && result.score > play(null, 4).result.score && state.score <= result.score); } assert.deepEqual(play(1, 9).state, play(1, 9).state); assert.notDeepEqual(play(1, 9).state, play(1, 10).state);
});

/* ---------- the input ---------- */
class Target { constructor() { this.handlers = new Map(); this.innerWidth = 1000; this.innerHeight = 500; this.captured = []; }
  addEventListener(type, handler) { if (!this.handlers.has(type)) this.handlers.set(type, new Set()); this.handlers.get(type).add(handler); }
  removeEventListener(type, handler) { this.handlers.get(type)?.delete(handler); }
  setPointerCapture(id) { this.captured.push(id); }
  send(type, more = {}) { const event = { type, prevented: false, stopped: false, button: 0, pointerType: 'touch', preventDefault() { event.prevented = true; }, stopPropagation() { event.stopped = true; }, ...more }; for (const handler of [...(this.handlers.get(type) || [])]) handler(event); return event; }
  get count() { return [...this.handlers.values()].reduce((n, set) => n + set.size, 0); } }
const touch = (id, x, y) => ({ pointerId: id, clientX: x, clientY: y });
test('several fingers at once, each its own', () => {
  let now = 0; const surface = new Target(), win = new Target(), slider = new Target(), input = createInput({ surface, win, clock: () => now });
  const heard = []; for (const type of ['down', 'move', 'up', 'tap']) input.on(type, (pointer) => heard.push(`${type}${pointer.id}`));
  let slid = 0; const off = drag(slider, { down: () => {}, move: ({ x }) => { slid = x; } });
  surface.send('pointerdown', touch(1, 100, 100)); surface.send('pointerdown', touch(2, 900, 400)); slider.send('pointerdown', touch(3, 10, 10));
  surface.send('pointermove', touch(1, 150, 100)); slider.send('pointermove', touch(3, 60, 10)); surface.send('pointermove', touch(2, 900, 380));
  assert.equal(input.pointers.size, 2); assert.equal(slid, 60); assert.equal(input.pointers.get(1).dx, 50); assert.equal(input.pointers.get(2).dy, -20); assert.ok(Math.abs(input.pointers.get(1).nx + 0.7) < 1e-9);
  input.endFrame(); assert.equal(input.pointers.get(1).dx, 0); assert.equal(input.pointers.get(1).x, 150);
  assert.ok(input.pointers.get(1).claim('orbit')); assert.ok(!input.pointers.get(1).claim('play'));
  now = 100; surface.send('pointerup', touch(1, 150, 100)); surface.send('pointerup', touch(2, 900, 380));
  assert.deepEqual(heard, ['down1', 'down2', 'move1', 'move2', 'up1', 'up2'], 'a finger that travelled is no tap');
  surface.send('pointerdown', touch(4, 5, 5)); now = 200; surface.send('pointerup', touch(4, 6, 5)); assert.equal(heard.at(-1), 'tap4');
  surface.send('pointerdown', touch(5, 5, 5)); surface.send('pointercancel', touch(5, 5, 5)); assert.equal(heard.at(-1), 'up5');
  off(); assert.equal(slider.count, 0); input.dispose(); assert.equal(surface.count + win.count, 0, 'nothing keeps listening');
});
test('keys: held, pressed once, bound, let go together, and Escape leaves', () => {
  const surface = new Target(), win = new Target(); let left = 0, bound = 0; const input = createInput({ surface, win, onEscape: () => left++ });
  input.bind(['Space'], { down: () => bound++, up: () => { bound += 10; } });
  assert.ok(win.send('keydown', { code: 'Space' }).prevented, 'the page does not scroll'); win.send('keydown', { code: 'Space', repeat: true }); assert.equal(bound, 1);
  assert.ok(input.hit('Space')); assert.ok(!input.hit('Space')); win.send('keyup', { code: 'Space' }); assert.equal(bound, 11);
  win.send('keydown', { code: 'KeyW' }); assert.equal(input.axis('KeyS', ['KeyW', 'ArrowUp']), 1);
  input.release(); assert.ok(!input.down('KeyW')); win.send('keydown', { code: 'KeyW', repeat: true }); assert.ok(!input.down('KeyW'), 'a key still held from before does not start again by itself');
  win.send('keyup', { code: 'KeyW' }); win.send('keydown', { code: 'KeyW' }); assert.ok(input.down('KeyW'));
  assert.ok(!win.send('keydown', { code: 'KeyR', ctrlKey: true }).prevented); assert.ok(!win.send('keydown', { code: 'Tab' }).prevented);
  win.send('keydown', { code: 'Escape', key: 'Escape' }); assert.equal(left, 1); input.dispose();
});
test('asleep nothing reaches the play, but Escape, the frame\'s keys and a touch do', () => {
  const surface = new Target(), win = new Target(), heard = [], input = createInput({ surface, win, onEscape: () => heard.push('escape'), onKey: (code) => { heard.push(code); return code === 'KeyP'; }, onTouch: () => heard.push('touch') });
  input.on('down', () => heard.push('down')); input.on('key', (code) => heard.push(`play ${code}`)); win.send('keydown', { code: 'KeyW' }); surface.send('pointerdown', touch(1, 5, 5)); assert.deepEqual(heard.splice(0), ['KeyW', 'play KeyW', 'down']);
  input.sleep(true); assert.ok(!input.down('KeyW'), 'what was held is let go'); assert.equal(input.pointers.size, 0);
  win.send('keydown', { code: 'Space' }); surface.send('pointerdown', touch(2, 5, 5)); surface.send('wheel', { deltaMode: 0, deltaY: 100 }); win.send('keydown', { code: 'Escape' }); assert.deepEqual(heard.splice(0), ['Space', 'touch', 'escape']); assert.ok(!input.hit('Space')); assert.equal(input.takeWheel(), 0);
  input.sleep(false); win.send('keydown', { code: 'KeyP' }); assert.deepEqual(heard.splice(0), ['KeyP']); assert.ok(!input.down('KeyP'), 'P is the frame\'s'); input.dispose();
});
test('it knows what one plays with, from the first touch on, and an arrow on a button ends the picture that plays by itself', () => {
  const surface = new Target(), win = new Target(), root = Object.assign(new Target(), { dataset: {} }), heard = []; win.matchMedia = () => ({ matches: true });
  const input = createInput({ surface, root, win, onKey: (code) => { heard.push(code); return false; } }), button = { closest: () => button };
  assert.equal(input.by, 'touch', 'a telephone, before anything is touched'); win.send('pointerdown', { pointerType: 'mouse' }); assert.deepEqual([input.by, root.dataset.by], ['mouse', 'mouse']); win.send('keydown', { code: 'Tab' }); assert.equal(input.by, 'keys'); win.send('pointerdown', { pointerType: 'touch' }); assert.deepEqual([input.by, root.dataset.by], ['touch', 'touch']);
  win.send('keydown', { code: 'KeyR', target: null }); assert.equal(input.by, 'keys'); heard.length = 0; win.send('keydown', { code: 'ArrowLeft', target: button }); assert.deepEqual(heard, [], 'awake the arrow is the button\'s alone'); assert.ok(!input.down('ArrowLeft'));
  input.sleep(true); win.send('keydown', { code: 'ArrowLeft', target: button }); win.send('keydown', { code: 'Enter', target: button }); assert.deepEqual(heard, ['ArrowLeft'], 'Enter presses the button, the arrow is told to the frame'); input.dispose();
  assert.equal(createInput({ surface: new Target(), win: new Target() }).by, 'mouse');
});
test('the wheel is the play\'s, in notches', () => {
  const surface = new Target(), win = new Target(), input = createInput({ surface, win }); let heard = 0; input.on('wheel', ({ notches }) => { heard += notches; });
  assert.ok(surface.send('wheel', { deltaMode: 0, deltaY: 100 }).prevented); surface.send('wheel', { deltaMode: 1, deltaY: 3 }); surface.send('wheel', { deltaMode: 0, deltaY: 9000 });
  assert.equal(heard, 5); assert.equal(input.takeWheel(), 5); assert.equal(input.takeWheel(), 0);
  assert.ok(surface.send('touchmove').prevented); assert.ok(surface.send('contextmenu').prevented); input.dispose();
});

/* ---------- the sound ---------- */
function fakeContext() {
  const log = [], param = () => ({ value: 0, cancelScheduledValues() {}, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime(v) { this.value = v; }, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = (kind) => ({ kind, gain: param(), frequency: param(), Q: param(), playbackRate: param(), threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(), connect: (to) => to, disconnect() {}, start() { log.push(kind); }, stop() {} });
  const gains = [];
  return { log, gains, state: 'suspended', currentTime: 0, sampleRate: 8000, destination: {}, createGain: () => { const made = node('gain'); gains.push(made); return made; }, createDynamicsCompressor: () => node('limit'), createWaveShaper: () => node('round'), createOscillator: () => node('tone'), createBufferSource: () => node('noise'), createBiquadFilter: () => node('filter'),
    createBuffer: (_, n) => ({ data: new Float32Array(n), getChannelData() { return this.data; } }), async resume() { this.state = 'running'; }, async suspend() { this.state = 'suspended'; }, async close() { this.state = 'closed'; } };
}
test('sound: off is silent, on sounds, hidden pauses, and it is closed at the end', async () => {
  const context = fakeContext(), heard = [], sound = createAudio({ context, on: false, onChange: (on) => heard.push(on) });
  let built = 0; sound.ready(() => built++); assert.equal(sound.tone(), null); assert.equal(sound.noise(), null); assert.equal(context.state, 'suspended'); assert.equal(built, 0);
  sound.set(true); await null; assert.equal(context.state, 'running'); assert.equal(built, 1); assert.ok(sound.running); assert.ok(sound.tone()); assert.ok(sound.noise()); assert.deepEqual(context.log, ['tone', 'noise']);
  const one = sound.buffer('x', 0.1, (data) => data.fill(1)); assert.equal(one, sound.buffer('x', 0.1, () => assert.fail('worked out twice'))); assert.ok(sound.play(one));
  sound.pause(true); await null; assert.equal(context.state, 'suspended'); sound.pause(false); await null; assert.equal(context.state, 'running');
  assert.equal(context.gains[0].gain.value, 1); sound.set(false); assert.equal(context.gains[0].gain.value, 0, 'the way to the ears is shut'); assert.equal(sound.tone(), null); assert.deepEqual(heard, [true, false]);
  sound.dispose(); await new Promise((resolve) => setTimeout(resolve, 120)); assert.equal(context.state, 'closed');
});

test('the sound words: each sounds, a play adds its own, a pause shuts the play\'s way and not the machine\'s', async () => {
  const context = fakeContext(), sound = createAudio({ context, on: true }); await null;
  for (const word of Object.keys(CUES)) { context.log.length = 0; assert.ok(sound.cue(word), word); assert.ok(context.log.length > 0, word); context.currentTime += 1; }
  assert.deepEqual(Object.keys(CUES), ['press', 'release', 'clunk', 'tick', 'bell', 'go', 'good', 'miss', 'best', 'end']);
  assert.throws(() => sound.cue('nothing')); let own = 0; sound.cues({ crunch: (kit, { gain }) => { own = gain; kit.noise(); } }); assert.ok(sound.cue('crunch', { gain: 0.5 })); assert.equal(own, 0.5);
  context.currentTime += 1; assert.ok(sound.cue('tick')); assert.ok(!sound.cue('tick'), 'at most fifteen a second'); context.currentTime += 0.1; assert.ok(sound.cue('tick'));
  sound.hush(true); assert.equal(sound.out.gain.value, 0); context.currentTime += 1; assert.ok(sound.machine.cue('press')); sound.hush(false); assert.equal(sound.out.gain.value, 1);
  const steered = [], voice = createAudio({ context: null, on: false }); const run = voice.voice(() => ({ set: (values) => steered.push(values) })); run.set({ level: 1 }); assert.deepEqual(steered, [], 'no sound, no error'); voice.dispose();
  const later = createAudio({ context: fakeContext(), on: false }), hum = later.voice(() => ({ set: (values) => steered.push(values) })); hum.set({ level: 2 }); later.set(true); assert.deepEqual(steered, [{ level: 2 }], 'it remembers what it was told'); hum.set({ level: 3 }); assert.equal(steered.length, 2); later.dispose(); sound.dispose();
});

/* ---------- the site's own modules and files ---------- */
test('the plays name the site\'s modules exactly as the site does', () => {
  // (the site's names are read from its own pages, module by module, not written down here: labels.mjs)
  const site = siteModules(), found = playNames({ site }); assert.ok(site.size > 100 && found.length > 10, `${site.size} modules, ${found.length} names`);
  assert.deepEqual(found.filter((one) => !one.right).map(({ file, name, wanted }) => `${file}: ${name}, the site: ${wanted.join(' or ') || 'does not load it'}`), [], 'node tools/play-tests/labels.mjs --write brings them up to date');
  for (const name of RUNTIME.filter((one) => one.endsWith('.js'))) for (const [, a, b] of text(`play/20270204/${name}`).matchAll(STATIC)) { const from = (a || b).split('?')[0]; if (from.startsWith('.')) assert.ok(existsSync(at(new URL(from, 'file:///play/20270204/').pathname.slice(1))), `${name}: ${from}`); }
  // and a wrong label is noticed
  const wrong = { of: () => ['studio-inspector-loader.js?v=other'], composed: new Set() }; assert.ok(playNames({ site: wrong }).every((one) => !one.right));
});
test('every package a play may ask for is the one its page shows, and is there', () => {
  const source = text('play/20270204/models.js'), pages = text('project-case-3d.js') + text('assets/studio-motion/index.json'), found = [...source.matchAll(/^\s+(\w+): '(assets\/studio-motion\/([\w-]+)\/manifest\.[0-9a-f]+\.json)'/gm)];
  assert.ok(found.length >= 10); assert.equal(found.length, [...source.matchAll(/^\s+\w+: 'assets\//gm)].length, 'every line of the list is read'); // (a game that wants one more adds its line)
  for (const [, key, path, folder] of found) {
    assert.ok(pages.includes(path.replace('assets/studio-motion/', '')), `${key}: ${path}`);
    const manifest = JSON.parse(text(path)), names = new Set(manifest.nodes.map((node) => node.name)); assert.equal(manifest.schema, 'studio-motion-v1'); assert.ok(names.size > 0);
    assert.ok(existsSync(at(`assets/studio-motion/${folder}/${manifest.buffers.geometry.url.split('?')[0]}`)), `${key}: ${manifest.buffers.geometry.url}`);
  }
});

/* ---------- every core in the folder keeps the contract ---------- */
test('each core has its rules only: no drawing, no page, no clock, no chance of its own', async () => {
  const cores = [...RUNTIME.filter((name) => name.endsWith('-core.js')).map((name) => `play/20270204/${name}`), 'tools/studio-play-20270119/example/example-core.js'], read = {}, shared = new Set();
  for (const path of cores) {
    const code = read[path] = text(path).replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ''), from = [...code.matchAll(STATIC)].map((m) => m[1] || m[2]);
    assert.doesNotMatch(code, /\bTHREE\.|\b(document|window|globalThis|localStorage|sessionStorage)\s*[.[]|\bnew Date\b|\bDate\.now|\bperformance\.now|\b(requestAnimationFrame|setTimeout|setInterval)\s*\(|Math\.random/, path); // (a disc may have a window of its own)
    assert.deepEqual(from.filter((one) => !one.startsWith('./')), [], `${path}: imports only its own files`);
    for (const one of from) shared.add(`play/20270204/${one.slice(2)}`);
  }
  // What another core imports is rules they share (race-core.js for the brake and the slalom): the same limits, but nobody plays it by itself. Every
  // other core is a whole game, and so is every core of the list of plays, whoever imports it.
  const whole = cores.filter((path) => !shared.has(path) || PLAYS.some((play) => path === `play/20270204/${play.key}-core.js`)); assert.ok(whole.length >= cores.length - shared.size && whole.includes('tools/studio-play-20270119/example/example-core.js'));
  for (const path of whole) {
    const core = await import(new URL(`../../${path}`, import.meta.url)); assert.ok(core.STEP > 0 && core.STEP <= 1 / 30, `${path}: STEP`);
    for (const name of ['create', 'step', 'result', 'bot']) assert.equal(typeof core[name], 'function', `${path}: ${name}`);
  }
  assert.ok([...shared].every((path) => path in read || !path.endsWith('-core.js')));
});
