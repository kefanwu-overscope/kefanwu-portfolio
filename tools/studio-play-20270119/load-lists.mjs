// Makes play/<release>/load-list.js: what each game fetches before its start screen can be played, so that ahead.js can ask for all of it at once.
//   node tools/studio-play-20270119/load-lists.mjs            opens every game in headless Chrome, as a computer and as a phone, and writes the list (about two minutes; needs PLAYWRIGHT_MODULE)
//   node tools/studio-play-20270119/load-lists.mjs steering,drive    only these; the others stay as they are
//   node tools/studio-play-20270119/load-lists.mjs --check    says without a browser which games' files have changed since (tools/play-tests/load.test.mjs asks the same)
// Run it again after any change to a game's imports or files. How the loading works: tools/studio-play-20270119/load.md
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { posix } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PLAYS, RELEASE } from '../../play/20270203/shell.js';
import { NAMES } from '../../play/20270203/names.js';

const ROOT = new URL('../../', import.meta.url), HERE = `play/${RELEASE}/`, FILE = `${HERE}load-list.js`, text = (path) => readFileSync(new URL(path, ROOT), 'utf8'), bare = (path) => path.split('?')[0];
const resolve = (from, name) => (name === 'three' ? 'vendor/three/0.185.0/build/three.module.js' : name.startsWith('three/addons/') ? `vendor/three/0.185.0/examples/jsm/${name.slice(13)}` : posix.normalize(posix.join(posix.dirname(bare(from)), name)));
const code = (path) => text(bare(path)).replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, '');
// every module that these files bring along at once, each under the very name it is imported by (another ?v is another module)
export function modulesOf(...from) {
  const found = new Set(), queue = [...from];
  while (queue.length) { const one = queue.shift(); if (found.has(one)) continue; found.add(one); for (const [, name] of code(one).matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{][^'"`;]*?\s*from\s*)?['"]([^'"]+)['"]/g)) queue.push(resolve(one, name)); }
  return [...found];
}
const page = () => new Set(modulesOf(text('experience.html').match(/<script type="module" src="([^"]+)"/)[1])); // (what the hall has already)
// the game's own file, the frame, and the parts of the interface that hud.js takes for it
// the modules a game's start screen stands with: the frame and its look. They come before the rest.
export function faceOf(key) { return partsOf(key, false); }
export function startOf(key) { return partsOf(key, true); }
function partsOf(key, whole) {
  const play = PLAYS.find((one) => one.key === key), name = NAMES[key] || { needs: 'play' }, race = name.needs === 'race', hands = !race || name.hands;
  const look = play.look === 'race' ? [] : name.skin ? [name.skin] : ['look-a.js', ...(hands ? ['hud-controls.js', 'look-a-play.js'] : []), ...(race ? ['race-hud.js'] : name.kind === 'line' ? ['look-a-map.js'] : [])], have = page();
  return modulesOf(`${HERE}frame.js`, ...(whole ? [`${HERE}${key}.js`] : []), ...look.map((one) => HERE + one)).filter((one) => !have.has(one));
}
// A short sum over the names of files that stand in a game's modules. When it changes, the list may be old.
export function sumOf(key) { const names = new Set(); for (const one of startOf(key)) { names.add(one); for (const [, , name] of code(one).matchAll(/(['"`])((?:(?!\1)[^\\\n]){0,200}?\.(?:webp|jpg|png|glb|gz|json|bin|ktx2|woff2|css|svg)|[^'"`\n]*assets\/[^'"`\n]*?)\1/g)) names.add(name); } return createHash('sha256').update([...names].sort().join('\n')).digest('hex').slice(0, 12); }

export function problems(lists) {
  const wrong = [], ready = PLAYS.filter((play) => play.ready).map((play) => play.key); for (const key of Object.keys(lists)) if (!ready.includes(key)) wrong.push(`${key}: no such game`);
  for (const key of ready) {
    const list = lists[key]; if (!list) { wrong.push(`${key}: not in the list`); continue; } const must = startOf(key), missing = must.filter((one) => !list.modules.includes(one)); if (missing.length) wrong.push(`${key}: imports ${missing.join(', ')}`); else if (faceOf(key).some((one) => list.modules.indexOf(one) >= list.face)) wrong.push(`${key}: another look`); if (!missing.length && list.sum !== sumOf(key)) wrong.push(`${key}: names other files than when the list was made`);
    for (const path of [...list.modules, ...list.sheets, ...list.fonts, ...list.pictures.map((one) => [one].flat()[0])]) if (!existsSync(new URL(bare(path), ROOT))) wrong.push(`${key}: ${path} is gone`);
    for (const [path, size] of list.files) if (!existsSync(new URL(path, ROOT))) wrong.push(`${key}: ${path} is gone`); else if (Math.abs(statSync(new URL(path, ROOT)).size - size) > size * 0.02 + 200) wrong.push(`${key}: ${path} has another size`); // (a text file counts its line ends otherwise in some checkouts)
  }
  return wrong;
}
export const readLists = async () => (await import(`${new URL(FILE, ROOT).href}?${Date.now()}`)).LISTS;

async function record(keys) {
  const require = createRequire(import.meta.url), { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright'), { serve } = require('../play-tests/load-measure.cjs'), site = await serve(fileURLToPath(ROOT)), seen = {}, SIZES = { wide: { viewport: { width: 1440, height: 900 } }, low: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
  for (const [who, size] of Object.entries(SIZES)) for (const key of keys) {
    const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] });
    try {
      const context = await browser.newContext({ ...size, ignoreHTTPSErrors: true }), tab = await context.newPage(); await tab.addInitScript(() => localStorage.setItem('kw_snd', 'off')); await tab.goto(`${site.base}/experience.html`); await tab.waitForFunction(() => window.__exp?.state === 'hall' && window.__exp.rested, null, { timeout: 60000 }); await tab.waitForTimeout(2500);
      const asked = []; tab.on('request', (one) => { const { pathname, search, origin } = new URL(one.url()); if (origin === site.base && !one.url().startsWith('blob:')) asked.push([one.resourceType(), decodeURIComponent(pathname.slice(1)) + search]); });
      const ran = await tab.evaluate(async (game) => { const ok = await window.__exp.gate.open(game, { walk: false, ahead: false }); return ok && window.__exp.play.phase; }, key); if (!['start', 'running', 'attract'].includes(ran)) throw new Error(`${key} did not open (${ran})`); seen[key] = { ...seen[key], [who]: [...asked] };
    } finally { await browser.close(); }
    process.stdout.write(`${who} ${key}: ${seen[key][who].length} requests\n`);
  }
  site.stop(); return seen;
}
function listOf(key, { wide, low }) {
  const of = (list, ...types) => [...new Set(list.filter(([type]) => types.includes(type)).map(([, path]) => path))], both = (...types) => [...new Set([...of(wide, ...types), ...of(low, ...types)])], have = page();
  const sized = both('fetch', 'xhr').filter((path) => !/\/music\/|\.m4a$|\.mp3$/.test(path)).map((path) => { const w = of(wide, 'fetch', 'xhr').includes(path), l = of(low, 'fetch', 'xhr').includes(path); return [path, statSync(new URL(bare(path), ROOT)).size, ...(w && l ? [] : [w ? 'wide' : 'low'])]; });
  return { sum: sumOf(key), modules: [...new Set([...startOf(key), ...both('script')])].filter((one) => !have.has(one)), sheets: both('stylesheet'), fonts: both('font'), pictures: both('image').map((path) => { const w = of(wide, 'image').includes(path), l = of(low, 'image').includes(path); return w && l ? path : [path, w ? 'wide' : 'tall']; }), files: sized };
}
// (the face's modules stand first in the list; face says how many they are)
const ordered = (key, { modules, ...one }) => { const face = faceOf(key).filter((path) => modules.includes(path)); return { ...one, face: face.length, modules: [...face, ...modules.filter((path) => !face.includes(path))] }; };
const written = (all, lists = Object.fromEntries(Object.entries(all).map(([key, one]) => [key, ordered(key, one)]))) => `// Made by tools/studio-play-20270119/load-lists.mjs: what each game fetches before it can be played. Not to be changed by hand.\n// files: [path, bytes, only for: 'wide' (computer) or 'low' (phone)]. pictures: path, or [path, only for: 'wide' or 'tall' (an upright window)]. face: so many of the modules, the first ones, are what the start screen stands with. sum: over the names in the game's modules; tools/play-tests/load.test.mjs fails when they change.\nexport const LISTS = {\n${Object.entries(lists).map(([key, one]) => `  ${key}: { sum: '${one.sum}', face: ${one.face},\n${['modules', 'sheets', 'fonts', 'pictures', 'files'].map((name) => `    ${name}: ${JSON.stringify(one[name])}`).join(',\n')} }`).join(',\n')},\n};\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ready = PLAYS.filter((play) => play.ready).map((play) => play.key), only = process.argv.slice(2).find((one) => !one.startsWith('--'))?.split(','), old = existsSync(new URL(FILE, ROOT)) ? await readLists() : {};
  if (process.argv.includes('--check')) { const wrong = problems(old); console.log(wrong.length ? `${wrong.join('\n')}\nRun: node tools/studio-play-20270119/load-lists.mjs ${[...new Set(wrong.map((one) => one.split(':')[0]))].join(',')}` : 'The list is up to date.'); process.exit(wrong.length ? 1 : 0); }
  if (!existsSync(new URL(FILE, ROOT))) writeFileSync(new URL(FILE, ROOT), written({})); // (ahead.js imports it)
  if (process.argv.includes('--order')) { writeFileSync(new URL(FILE, ROOT), written(old)); console.log('Written anew in its order.'); process.exit(0); }
  const keys = only || ready, seen = await record(keys), lists = Object.fromEntries(ready.map((key) => [key, seen[key] ? listOf(key, seen[key]) : old[key]]).filter(([, one]) => one)); writeFileSync(new URL(FILE, ROOT), written(lists)); console.log(`${FILE}: ${Object.keys(lists).length} games`); process.exit(0);
}
