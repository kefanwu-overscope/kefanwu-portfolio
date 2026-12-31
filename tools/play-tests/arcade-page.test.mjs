// The page of Project Arcade by its files: what it fetches ahead is what it needs, nothing of the old room comes with it, and without 3D it still says what there is.
//   node --test tools/play-tests/arcade-page.test.mjs        node tools/play-tests/arcade-page.test.mjs --list   prints the modulepreload lines
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync, existsSync } from 'node:fs';
import { posix } from 'node:path';
import { PLAYS } from '../../play/20270204/shell.js';

const url = (path) => new URL(`../../${path}`, import.meta.url), text = (path) => readFileSync(url(path), 'utf8'), page = text('experience.html'), SCRIPT = 'arcade-20270122.js';
const THREE = { three: 'vendor/three/0.185.0/build/three.module.js' }, resolve = (from, name) => (name === 'three' ? THREE.three : name.startsWith('three/addons/') ? `vendor/three/0.185.0/examples/jsm/${name.slice(13)}` : posix.normalize(posix.join(posix.dirname(from), name)));
const bare = (code) => code.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, '');
// every module that `file` brings along: at once (static) or, with `later`, also what it may ask for afterwards
export function graph(file, { later = false } = {}) {
  const found = new Set(), queue = [file];
  while (queue.length) {
    const one = queue.shift(); if (found.has(one)) continue; found.add(one); const code = bare(text(one.split('?')[0]));
    const names = [...code.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w*{][^'"`;]*?\s*from\s*)?['"]([^'"]+)['"]/g), ...(later ? code.matchAll(/\bimport\(\s*['"]([^'"]+)['"]/g) : [])].map((m) => m[1]);
    for (const name of names) queue.push(resolve(one, name));
  }
  return found;
}
if (process.argv.includes('--list')) { for (const one of [...graph(SCRIPT)].sort((a, b) => b.startsWith('vendor') - a.startsWith('vendor'))) console.log(`    <link rel="modulepreload" href="${one}" />`); process.exit(0); }

test('the list of modules fetched ahead is exactly what the script imports, each under the same name', () => {
  const ahead = [...page.matchAll(/<link rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ahead).size, ahead.length);
  const own = page.match(/<script type="module" src="([^"]+)"/)[1]; assert.equal(own.split('?')[0], SCRIPT); // (the page's own script carries a label; it is fetched ahead under the same one)
  assert.deepEqual([...ahead].sort(), [...graph(SCRIPT)].map((one) => (one === SCRIPT ? own : one)).sort()); for (const one of ahead) assert.ok(existsSync(url(one.split('?')[0])), one);
});
test('the layout and the hall\'s list are fetched ahead under the names the script uses', () => {
  const code = text(SCRIPT), layout = code.match(/LAYOUT = '([^']+)'/)[1], hall = code.match(/HALL = '([^']+)'/)[1];
  for (const one of [layout, `${hall}manifest.json`]) { assert.ok(existsSync(url(one)), one); assert.match(page, new RegExp(`<link rel="preload" as="fetch" href="${one.replaceAll('.', '\\.')}" crossorigin`)); }
});
test('one name for one module: nothing comes twice, whatever the visitor opens', () => {
  const all = [...graph(SCRIPT, { later: true })], plain = all.map((one) => one.split('?')[0]); assert.ok(all.length > 60, `${all.length}`);
  const twice = plain.filter((one, i) => plain.indexOf(one) !== i); assert.deepEqual(twice, []);
});
// (what stays of it: the résumé reader, the clock of the games' quality, and the table and materials of the exhibits that hall and games show)
test('no file of the old room comes with the page', () => {
  const allowed = new Set(['experience-resume.js', 'experience-resume-assets.js', 'experience-resume-content.js', 'experience-quality.js', 'experience-exhibits.js']);
  for (const one of graph(SCRIPT, { later: true })) { const file = one.split('?')[0]; if (/^experience/.test(file)) assert.ok(allowed.has(file), file); }
  assert.doesNotMatch(page, /experience(-[\w-]+)?\.(js|css)/); assert.doesNotMatch(page.replace(/<meta[^>]*og:image[^>]*>/g, ''), /studio-20261022|3D Studio/i);
});
test('without 3D the page names every project with a link, and every game', () => {
  const window = {}; vm.runInNewContext(text('project-data.js'), { window }); const list = page.split('class="arcade-plain"')[1], unescape = (t) => t.replaceAll('&amp;', '&');
  const rows = [...list.matchAll(/<li><a href="case-study\.html\?project=(\w+)">([^<]+)<\/a> <small>([^<]+)<\/small>(?: <span>Games?: ([^<]+)<\/span>)?<\/li>/g)].map(([, key, title, kicker, games]) => ({ key, title: unescape(title), kicker: unescape(kicker), games: games ? games.split(', ') : [] }));
  assert.deepEqual(rows.map((row) => row.key).sort(), Object.keys(window.projectData).filter((key) => !['ansysCfd', 'formlabs'].includes(key)).sort(), 'every project but the two that were taken off the site');
  for (const { key, title, kicker, games } of rows) { assert.equal(title, window.projectData[key].title); assert.equal(kicker, window.projectData[key].kicker); assert.deepEqual(games, PLAYS.filter((play) => play.project === key).map((play) => play.title)); }
  assert.match(list, /assets\/kefan-wu-resume\.pdf/); assert.match(page, new RegExp(`its ${PLAYS.length} games`)); assert.match(page, /<noscript>.*arcade-plain \{ display: block/);
});
test('the page is English, has no violet, no brand and no arrow to the corner', () => {
  for (const file of ['experience.html', SCRIPT, 'arcade-20270122.css', 'arcade-resume-20270122.js', 'arcade-resume-20270122.css']) { const code = text(file); assert.doesNotMatch(code, /[\u3400-\u9fff]/, file); assert.doesNotMatch(code, /↗/, file); assert.doesNotMatch(code, /purple|violet|indigo/i, file); }
});
