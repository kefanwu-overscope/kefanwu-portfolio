// Loading: the made list of what each game fetches is up to date, and what is fetched ahead reaches the game once, wholly and only where it may.
//   node --test tools/play-tests/load.test.mjs        When the first test fails: node tools/studio-play-20270119/load-lists.mjs <the games it names> (load.md)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { problems } from '../studio-play-20270119/load-lists.mjs';
import { LISTS } from '../../play/20270203/load-list.js';
import { noise } from '../../play/20270203/race-scenery-course.js';

const text = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('the list of what each game fetches is up to date', () => { const wrong = problems(LISTS); assert.deepEqual(wrong, [], `\n${wrong.join('\n')}\nRun: node tools/studio-play-20270119/load-lists.mjs ${[...new Set(wrong.map((one) => one.split(':')[0]))].join(',')}`); });
test('no music and no file of a visitor\'s later choice is in it, and nothing twice', () => {
  for (const [key, list] of Object.entries(LISTS)) { const all = [...list.modules, ...list.sheets, ...list.fonts, ...list.pictures.map((one) => [one].flat()[0]), ...list.files.map(([path]) => path)]; assert.equal(new Set(all).size, all.length, key); assert.ok(!all.some((path) => /\/music\/|\.m4a$|\.mp3$/.test(path)), key);
    for (const who of ['wide', 'low']) { const sum = list.files.filter(([, , only]) => !only || only === who).reduce((a, [, size]) => a + size, 0); assert.ok(sum < (who === 'wide' ? 2.8e6 : 2.0e6), `${key} ${who}: ${sum} bytes before the first picture`); } }
});

// a page of cardboard: links load at once, the server counts what is asked of it
async function page({ connection = {}, lowTier = false, refuse = null, ready = true } = {}) {
  const asked = [], links = [], begun = [], waiting = []; globalThis.document = { baseURI: 'https://site.test/experience.html', createElement: () => ({ setAttribute(name, value) { this[name] = value; }, remove() {} }), head: { append(link) { links.push(link); queueMicrotask(() => link.onload()); } } };
  Object.defineProperty(globalThis, 'navigator', { value: { connection }, configurable: true, writable: true });
  globalThis.fetch = async (url, { signal } = {}) => { const at = String(url); asked.push(at); if (!ready) await new Promise((yes, no) => { waiting.push(yes); signal?.addEventListener('abort', () => no(signal.reason)); }); if (refuse && at.includes(refuse)) return new Response('', { status: 503 }); return new Response(new TextEncoder().encode(`file ${at.split('/').pop()}`), { headers: { 'Content-Type': 'image/webp' } }); };
  const { createAhead } = await import(`../../play/20270203/ahead.js?${Math.random()}`), plays = Object.keys(LISTS).map((key) => ({ key })), ahead = createAhead({ host: () => ({ lowTier }), plays, frame: async () => ({ early: (play) => begun.push(play?.key ?? null) }) });
  return { ahead, asked, links, begun, waiting, base: new URL('../../', import.meta.url).href };
}
const soon = (ms = 40) => new Promise((yes) => setTimeout(yes, ms)), HEAVY = 'brakeSim';

test('a press on Play asks for everything at once, and the game\'s own requests are answered with it', async () => {
  const { ahead, asked, links, base } = await page(); ahead.open(HEAVY); await soon(); const { sheets, fonts, pictures, files: all } = LISTS[HEAVY], files = all.filter(([, , only]) => only !== 'low'), before = asked.length;
  assert.equal(before, files.length + sheets.length + fonts.length + pictures.length); assert.equal(new Set(asked).size, before); assert.equal(links.length, LISTS[HEAVY].modules.length); assert.ok(links.every((one) => one.rel === 'modulepreload')); /* (a preload that nobody uses is a complaint in the console) */ assert.equal(ahead.share(HEAVY), 1);
  for (const [path] of files) { const answer = await fetch(base + path); assert.equal(answer.status, 200); assert.equal(await answer.text(), `file ${path.split('/').pop()}`); assert.equal(answer.headers.get('content-type'), 'image/webp'); } assert.equal(asked.length, before, 'asked twice');
  await fetch('https://site.test/other.webp'); assert.equal(asked.length, before + 1); ahead.close(HEAVY); assert.equal(ahead.kept.files, 0); await fetch(base + files[0][0]); assert.equal(asked.length, before + 2); // (closed: the browser's own store has them)
});
test('an upright window gets its own loading picture, a wide one the other', async () => { const names = async (width, height) => { Object.assign(globalThis, { innerWidth: width, innerHeight: height }); const { ahead, asked } = await page(); ahead.open('jacket'); await soon(60); return asked.map((one) => one.split('/').pop()); }, tall = await names(390, 844), wide = await names(1440, 900); assert.ok(tall.includes('start-tall.webp') && !tall.includes('start.webp')); assert.ok(wide.includes('start.webp') && !wide.includes('start-tall.webp')); });
test('a phone gets the files of a phone', async () => { const { ahead, asked } = await page({ lowTier: true }); ahead.open(HEAVY); await soon(); assert.ok(asked.length && !asked.some((at) => LISTS[HEAVY].files.some(([path, , only]) => only === 'wide' && at.endsWith(path)))); });
test('a file that does not come is asked for once more by the game itself, and says itself what is wrong', async () => { const [[path]] = LISTS[HEAVY].files, { ahead, asked, base } = await page({ refuse: path }); ahead.open(HEAVY); const answer = await fetch(base + path); assert.equal(answer.status, 503); assert.equal(asked.filter((at) => at.endsWith(path)).length, 2); });
test('a file that was handed over is not held by the signal it was asked for with', async () => { // (three.js asks with a signal that hangs on one of the whole page: a listener left there kept 1.5 MB of every race that was opened)
  const { ahead, base } = await page(); ahead.open(HEAVY); await soon(); const stop = new AbortController(), on = stop.signal.addEventListener, off = stop.signal.removeEventListener; let ears = 0; stop.signal.addEventListener = function (...all) { ears++; return on.apply(this, all); }; stop.signal.removeEventListener = function (...all) { ears--; return off.apply(this, all); };
  const mine = fetch(base + LISTS[HEAVY].files[0][0], { signal: stop.signal }); assert.equal(ears, 1); await (await mine).arrayBuffer(); assert.equal(ears, 0); ahead.close(HEAVY);
});
test('a game that is left lets go of its requests', async () => { const { ahead, base } = await page({ ready: false }), stop = new AbortController(); ahead.open(HEAVY); await soon(); const mine = fetch(base + LISTS[HEAVY].files[0][0], { signal: stop.signal }); stop.abort(); await assert.rejects(mine, { name: 'AbortError' }); ahead.close(HEAVY); assert.equal(ahead.kept.files, 0); });
test('who stands at a machine has its game coming; who passes by has not; with "save data" nobody has', async () => {
  const one = await page(); one.ahead.aim(HEAVY, 'near'); await soon(120); one.ahead.aim(null); await soon(500); assert.equal(one.asked.length, 0);
  one.ahead.aim(HEAVY, 'near'); await soon(560); assert.ok(one.asked.length > 5); assert.deepEqual(one.begun, [HEAVY]); one.ahead.aim(null); await soon(); assert.deepEqual(one.begun, [HEAVY, null], 'what was begun for him is let go');
  const list = await page(); list.ahead.aim(HEAVY, 'list'); await soon(360); assert.ok(list.asked.length > 5); assert.deepEqual(list.begun, []); // (a row in the list: its files, no work yet)
  const less = await page({ connection: { saveData: true } }); less.ahead.aim(HEAVY, 'way'); await soon(60); assert.equal(less.asked.length, 0); less.ahead.open(HEAVY); await soon(); assert.ok(less.asked.length > 5);
});
test('a phone fetches for one machine at a time', async () => { const { ahead, asked } = await page({ lowTier: true, ready: false }); ahead.aim('steering', 'way'); await soon(40); ahead.aim('weld', 'way'); await soon(40); assert.deepEqual(ahead.kept.games, ['weld']); assert.equal(ahead.kept.files, LISTS.weld.files.filter(([, , only]) => only !== 'wide').length); assert.ok(asked.length); });

test('the quicker noise of the land is the old one, to the last digit', () => {
  const chance = (a, b = 0, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 15), 2246822519); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }, mix = (a, b, t) => a + (b - a) * t;
  const plain = (x, y, seed) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * u * (u * (u * 6 - 15) + 10), b = v * v * v * (v * (v * 6 - 15) + 10), g = (di, dj) => { const q = chance(i + di, j + dj, seed) * 6.283185307; return Math.cos(q) * (u - di) + Math.sin(q) * (v - dj); }; return 1.42 * mix(mix(g(0, 0), g(1, 0), a), mix(g(0, 1), g(1, 1), a), b); };
  for (let k = 0; k < 60000; k++) { const x = Math.sin(k * 1.7) * 800, y = Math.cos(k * 0.9) * 800, seed = k % 53; assert.equal(noise(x, y, seed), plain(x, y, seed)); }
});
test('shaders are built for the way the stage is drawn: with shadows', () => { const code = text('play/20270203/stage.js'), body = code.slice(code.indexOf('export function compileUntil'), code.indexOf('const RAD')); assert.match(body, /shadowMap\.enabled = true; shadowMap\.type = THREE\.PCFShadowMap;[\s\S]*compileAsync[\s\S]*finally[\s\S]*shadowMap\.enabled = enabled/); });
