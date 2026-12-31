// The music's clock, its table and its files, without a browser.   node --test tools/play-tests/music.test.mjs
// What one hears (seams, layers in step, switches, leaving) is tried in Chrome: music-browser.cjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process'; import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AHEAD, FRAME, LEVEL, PIECE, SEAM, createClock, createMusic, wanted } from '../../play/20270203/music.js';
import { MUSIC } from '../../play/20270203/names.js';
import { PLAYS } from '../../play/20270203/shell.js';

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url)), FOLDERS = [...new Set(['20270127/loops', ...Object.values(MUSIC).map((one) => one.folder).filter(Boolean)])], RATES = [48000, 44100, 96000];
const START = 20 * FRAME + 1105, LISTS = [[128, 40], [120, 40], [93, 24], [174, 64], [110, 32]].map(([bpm, beats]) => ({ rate: 48000, start: START, length: Math.round(beats * 60 / bpm * 48000 / 160) * 160, bpm: beats * 60 * 48000 / (Math.round(beats * 60 / bpm * 300) * 160), beats: 4 }));
const sets = FOLDERS.flatMap((folder) => { const path = at(`assets/play/${folder}/`); return existsSync(path) ? readdirSync(path).filter((name) => name.endsWith('.json')).map((name) => ({ folder, path, name })) : []; });

test('the clock is whole samples: pieces fill a loop without a gap or a double, at every rate', () => {
  for (const list of LISTS) for (const rate of RATES) {
    const clock = createClock(list, rate); assert.equal(clock.loop * list.rate, list.length * rate, 'the loop is whole samples of the device: it never drifts'); assert.equal(clock.edges[0], 0); assert.equal(clock.edges.at(-1), clock.loop);
    clock.zero = 12345; let next = clock.zero + 777, end = clock.zero + 5 * clock.loop, steps = 0; while (next < end) { const part = clock.piece(next); assert.equal(part.from, clock.place(next)); assert.ok(part.long > 0 && part.long <= 1.6 * PIECE * rate); assert.ok(clock.edges.includes(part.from + part.long)); next += part.long; steps++; } assert.ok(steps >= 5 * (clock.edges.length - 1));
  }
});
test('the frames read for a piece hold it, with what the decoder needs before it and the seam after it', () => {
  for (const list of LISTS) for (const rate of RATES) {
    const clock = createClock(list, rate), k = rate / list.rate, all = Math.ceil((list.length + 40 * FRAME + 1105) / FRAME) + 1;
    for (let i = 0; i + 1 < clock.edges.length; i++) for (const from of [clock.edges[i], clock.edges[i] + 4321]) { const part = { from, long: clock.edges[i + 1] - from }, { a, b, offset } = clock.frames(part, all); assert.ok(Number.isInteger(offset)); assert.equal(a % 5, 0); assert.equal(a * FRAME * k, Math.round(a * FRAME * k)); assert.ok(a === 0 || offset >= 4 * FRAME * k - 1, 'four frames to settle'); assert.ok(offset + part.long + clock.seam <= (b - a) * FRAME * k, `the seam lies inside: ${offset + part.long + clock.seam} of ${(b - a) * FRAME * k}`); assert.ok(b <= all); assert.equal(a * FRAME * k + offset, clock.first + from, 'the right place of the file'); }
  }
});
test('the next beat, half beat and bar', () => {
  const clock = createClock(LISTS[1], 48000); clock.zero = 1000; assert.equal(clock.next(1000), 1000); assert.equal(clock.next(1001), 25000); assert.equal(clock.next(1001, 0.5), 13000); assert.equal(clock.next(1001, 4), 97000); assert.equal(clock.next(1000 + clock.loop - 5, 4), 1000 + clock.loop);
});
test('how loud a layer is wanted', () => {
  const run = { phase: 'running', heat: 0.5, mood: 'hot' }, start = { ...run, phase: 'start' }, drive = { heat: [0.2, 0.8] };
  assert.equal(wanted('base', {}, start), 1); assert.equal(wanted('beat', {}, start), 0); assert.equal(wanted('pad', { start: true }, start), 1); assert.equal(wanted('drive', drive, start), 0); assert.equal(wanted('beat', {}, { ...run, phase: 'countdown' }), 1); assert.equal(wanted('beat', {}, { ...run, phase: 'done' }), 0);
  assert.equal(wanted('drive', drive, { ...run, heat: 0.1 }), 0); assert.equal(wanted('drive', drive, { ...run, heat: 1 }), 1); assert.ok(Math.abs(wanted('drive', drive, run) - Math.SQRT1_2) < 1e-9, 'equal power in the middle'); assert.equal(wanted('drive', { ...drive, gain: 0.5 }, { ...run, heat: 1 }), 0.5);
  assert.equal(wanted('hot', { mood: 'hot' }, run), 1); assert.equal(wanted('cold', { mood: 'cold' }, run), 0); assert.equal(wanted('cold', { mood: 'cold', start: true }, start), 1, 'on the start screen stands the one that was chosen for it');
});
test('nobody asks for music who may not: before a touch, with Sound off, with saved data, without a set', async () => {
  const context = { sampleRate: 48000, currentTime: 0, createGain: () => ({ gain: param(), connect: (to) => to, disconnect() {} }), createBiquadFilter: () => ({ Q: param(), frequency: param(), connect: (to) => to }) }, param = () => ({ value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {} });
  const tried = async (what, given = {}, on = true) => { const asked = [], music = createMusic({ audio: { on, running: true, context, join() {}, ready: (f) => f() }, folder: 'https://x.test/', load: async (url) => { asked.push(String(url)); throw new Error('offline'); }, saves: () => false, may: () => true, awake: () => true, clockwork: false, ...given }); music.use(what); music.turn('start'); music.pump(); await music.idle(); await new Promise((r) => setTimeout(r)); music.pump(); music.heat(1); music.duck(); music.top(2); music.prepare(true); music.end(true); music.turn('running'); music.dispose(); return asked; };
  assert.deepEqual(await tried({ set: 'a' }), ['https://x.test/a.json'], 'once, and not again until the next start'); assert.deepEqual(await tried({ set: 'a' }, { may: () => false }), []); assert.deepEqual(await tried({ set: 'a' }, {}, false), []); assert.deepEqual(await tried({ set: 'a' }, { saves: () => true }), []); assert.deepEqual(await tried({}), []); assert.deepEqual(await tried({ set: 'a', waits: true }), [], 'a game that keeps it back');
  const asked = [], music = createMusic({ audio: { on: true, running: true, context, join() {}, ready: (f) => f() }, folder: 'https://x.test/', load: async (url) => { asked.push(String(url)); throw new Error('offline'); }, saves: () => false, may: () => true, awake: () => true, clockwork: false }); music.use({ set: 'a', waits: true }); music.turn('start'); music.turn('running'); await music.idle(); assert.deepEqual(asked, []); music.play(); await music.idle(); assert.equal(asked.length, 1, 'and lets it come later'); music.dispose();
});
test('a line that is slower than the music, or stops: silence for a while, never a piece laid over itself', async () => {
  const param = () => ({ value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} }), node = (more) => ({ connect: (to) => to, disconnect() {}, ...more }), laid = [];
  const context = { sampleRate: 48000, currentTime: 0, createGain: () => node({ gain: param() }), createBiquadFilter: () => node({ Q: param(), frequency: param() }), decodeAudioData: async (bytes) => ({ length: bytes.byteLength / 384 * FRAME, numberOfChannels: 2 }), createBufferSource: () => node({ start(at, offset, long) { this.item = { at, end: at + long, own: this }; laid.push(this.item); }, stop() { this.onended?.(); } }) };
  const size = 384 * 1400, list = { set: 'a', rate: 48000, start: START, length: 1500000, bpm: 120, beats: 4, layers: { base: { file: 'a.mp3', bytes: size, frame: 384, channels: 2 } } }; let come = null; const at = (seconds) => new Promise((yes) => { come = { seconds, yes }; }), parts = [[0, 0.3], [30, 0.62], [45, 1]]; let sent = 0;
  const music = createMusic({ audio: { on: true, running: true, context, join() {}, ready: (f) => f() }, folder: 'https://x.test/', saves: () => false, may: () => true, awake: () => true, clockwork: false, load: async (url) => (/json/.test(url) ? { ok: true, json: async () => list } : { ok: true, body: { getReader: () => ({ async read() { const part = parts.shift(); if (!part) return { done: true }; if (part[0]) await at(part[0]); const end = Math.round(size * part[1]), value = new Uint8Array(end - sent); sent = end; return { done: false, value }; } }) } }) });
  const calm = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); await new Promise((r) => setTimeout(r)); }; music.use({ set: 'a' }); music.turn('running'); let quiet = 0; for (let k = 0; k < 260; k++) { context.currentTime = k / 4; if (come && come.seconds <= context.currentTime) { come.yes(); come = null; } music.pump(); await calm(); for (const one of laid) if (one.end < context.currentTime) one.own.onended?.(); if (k > 8 && !laid.some((one) => one.at <= context.currentTime && one.end >= context.currentTime)) quiet++; } music.dispose();
  laid.sort((a, b) => a.at - b.at); for (let i = 1; i < laid.length; i++) assert.ok(laid[i].at >= laid[i - 1].end - SEAM - 1e-3, `at ${laid[i].at.toFixed(2)} s a second one, while the one from ${laid[i - 1].at.toFixed(2)} lasts until ${laid[i - 1].end.toFixed(2)}`); assert.ok(quiet > 10, `it waited ${quiet / 4} s`); assert.ok(laid.at(-1).end > 60, 'and goes on');
});
test('the table names real games and real sets; the electric guitar has none', () => {
  const keys = PLAYS.map((play) => play.key); assert.ok(!('telecaster' in MUSIC));
  for (const [key, value] of Object.entries(MUSIC)) { const one = typeof value === 'string' ? { set: value } : value; assert.ok(keys.includes(key), key); assert.ok(sets.some((set) => set.name === `${one.set}.json` && set.folder === (one.folder || FOLDERS[0])), `${key}: no set "${one.set}"`); assert.deepEqual(Object.keys(one).filter((name) => !['set', 'level', 'first', 'waits', 'words', 'folder'].includes(name)), []); if (key === 'education') assert.equal(one.waits, true, 'silent until its building part asks'); }
});
test('every set is what its list says: whole frames of the file, a loop that is whole at every rate, endings', () => {
  for (const { path, name } of sets) {
    const list = JSON.parse(readFileSync(join(path, name), 'utf8')), own = readdirSync(path).filter((file) => file.startsWith(`${list.set}-`)); assert.equal(`${list.set}.json`, name); assert.equal(list.length % 160, 0, `${name}: a loop of whole 1/300 s`); assert.ok(list.layers.base, `${name}: a base layer`); assert.ok(list.start >= 5 * FRAME);
    assert.ok(Math.abs(list.length / list.rate * list.bpm / 60 / list.beats % 1) < 1e-3 || Math.abs(list.length / list.rate * list.bpm / 60 / list.beats % 1) > 0.999, `${name}: whole bars`);
    const all = [...Object.values(list.layers), ...Object.values(list.endings || {})]; assert.deepEqual(own.sort(), all.map((one) => one.file).sort(), `${name}: no file more, none less`);
    for (const one of all) { const bytes = readFileSync(join(path, one.file)); assert.equal(bytes.length, one.bytes, one.file); assert.equal(one.bytes % one.frame, 0, one.file); for (let i = 0; i < bytes.length; i += one.frame) { assert.ok(bytes[i] === 0xff && (bytes[i + 1] & 0xe0) === 0xe0, `${one.file}: a frame begins at ${i}`); const main = ((bytes[i + 4] << 1) | (bytes[i + 5] >> 7)); assert.equal(main, 0, `${one.file}: frame ${i / one.frame} stands for itself`); } }
    for (const one of Object.values(list.layers)) assert.ok(one.bytes >= Math.ceil((list.start + list.length + SEAM * list.rate) / FRAME) * one.frame, `${one.file}: the loop with its seam is inside`);
  }
});
test('a set may lie in a folder of its own: its list and its files are asked for there', async () => {
  const [mine] = Object.values(MUSIC).filter((one) => one.folder), asked = [], param = () => ({ value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {} }), context = { sampleRate: 48000, currentTime: 0, createGain: () => ({ gain: param(), connect: (to) => to, disconnect() {} }), createBiquadFilter: () => ({ Q: param(), frequency: param(), connect: (to) => to }) };
  const music = createMusic({ audio: { on: true, running: true, context, join() {}, ready: (f) => f() }, folder: 'https://x.test/', load: async (url) => { asked.push(new URL(url).pathname); if (/json$/.test(url)) return { ok: true, json: async () => JSON.parse(readFileSync(at(`assets/play/${mine.folder}/${mine.set}.json`), 'utf8')) }; throw new Error('offline'); }, saves: () => false, may: () => true, awake: () => true, clockwork: false });
  music.use({ set: mine.set, folder: mine.folder }); music.turn('start'); music.pump(); await music.idle(); assert.deepEqual(asked.map((path) => path.slice(path.indexOf('/assets/'))), [`/assets/play/${mine.folder}/${mine.set}.json`, `/assets/play/${mine.folder}/${mine.set}-base.mp3`]);
});
test('small and simple: what the frame loads for it, and how loud it may be', () => { assert.ok(statSync(at('play/20270203/music.js')).size < 22 * 1024); assert.ok(LEVEL <= 0.5 && AHEAD >= 2); assert.doesNotMatch(readFileSync(at('play/20270203/music.js'), 'utf8'), /setInterval|new Audio\(/); });
const encoder = spawnSync(process.env.FFMPEG || 'ffmpeg', ['-version']).error ? 'needs ffmpeg: on the path, or its place in FFMPEG' : false;
test('the packing tool writes such a set (a noise that stands for music)', { skip: encoder }, async () => {
  const folder = mkdtempSync(join(tmpdir(), 'music-pack-')); try { const { tones } = await import('./music-tones.mjs'), { list } = tones(folder, { seconds: 10, score: { set: 'tiny', bpm: 120, beats: 4, kbps: 128, layers: { base: {}, drive: { heat: [0.2, 1], kbps: 96 } }, endings: { won: {} } } }); assert.equal(list.length, 480000); assert.equal(list.start, START); assert.deepEqual(readdirSync(folder).sort(), ['tiny-base.mp3', 'tiny-drive.mp3', 'tiny-won.mp3', 'tiny.json']); assert.deepEqual(list.layers.drive.heat, [0.2, 1]); assert.equal(statSync(join(folder, 'tiny-base.mp3')).size, list.layers.base.bytes); } finally { rmSync(folder, { recursive: true, force: true }); }
});
