// What several parts of Project Arcade say in more than one place, held to the one that rules.   node --test tools/play-tests/one-table.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { PLAYS, findPlay } from '../../play/20270119/shell.js';
import { NAMES, nameOf } from '../../play/20270119/names.js';
import { RACE_GAMES } from '../../play/20270119/race-hud.js';

const text = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'), json = (path) => JSON.parse(text(path));

test('a game\'s name and sentence are those of PLAYS (shell.js), whoever asks', () => {
  for (const play of PLAYS) {
    assert.equal(play.sign, play.title.toUpperCase(), play.key);
    for (const said of [nameOf(play.key), nameOf(play.key, play.title, play.line)]) { assert.equal(said.title, play.title); assert.equal(said.lines.join(' '), play.sign); assert.equal(said.about, play.line); }
    assert.equal(NAMES[play.key].lines.join(' '), play.sign, `${play.key}: its row in names.js breaks another name`);
  }
  for (const [key, game] of Object.entries(RACE_GAMES)) { assert.equal(game.name.join(' '), findPlay(key).sign); assert.equal(game.about, findPlay(key).line); }
  // a new name needs one change; its letters are then set as large as they fit
  const other = nameOf('pool', 'Quite Another Name', 'Play it.'); assert.equal(other.lines.join(' '), 'QUITE ANOTHER NAME'); assert.equal(other.about, 'Play it.'); assert.equal(other.accent, nameOf('pool').accent);
});
test('the list is fetched once: names.js asks for it under the name the page uses', () => {
  const [, asked] = text('play/20270119/names.js').match(/from '\.\/(shell\.js[^']*)'/), page = [...text('experience.html').matchAll(/play\/20270119\/(shell\.js[^"']*)/g)].map((m) => m[1]);
  assert.ok(page.length); for (const one of page) assert.equal(asked, one);
});
test('the hall\'s machines carry the names of PLAYS, and each game has one', () => {
  const machines = json('tools/studio-play-20270119/hall/layout.json').items.filter((item) => item.game); assert.deepEqual(machines.map((item) => item.game).sort(), PLAYS.map((play) => play.key).sort());
  for (const item of machines) assert.equal(item.sign, findPlay(item.game).sign, item.id);
});
test('the hall shows the exhibits the site shows now', () => {
  const now = new Set(Object.values(json('models/room-current/index.json').projects).map((one) => JSON.stringify(one).match(/models\/room-current\/[\w.]+|[\w]+\.[0-9a-f]{16}\.glb\.gz/)[0].split('/').pop()));
  const shown = [...text('assets/play/20270122/hall/manifest.json').matchAll(/models\/room-current\/([\w.]+)/g)].map((m) => m[1]); assert.ok(shown.length > 5);
  for (const file of shown) { assert.ok(existsSync(new URL(`../../models/room-current/${file}`, import.meta.url)), file); assert.ok(now.has(file), `${file} is not the present one`); }
});
