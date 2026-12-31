// Every place of the hall leads somewhere: names, lines and what can be opened, from the layout, the table of games and the project pages.   node --test tools/play-tests/walk-places.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { readHall } from '../../play/20270203/walk/walk-hall.js';
import { namesOf, offersOf, placeOfGame, placeOfProject } from '../../play/20270203/walk/walk-places.js';
import { PLAYS, findPlay } from '../../play/20270203/shell.js';

const text = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8'), window = {}; vm.runInNewContext(text('project-data.js'), { window });
const projects = window.projectData, layout = JSON.parse(text('tools/studio-play-20270119/hall/layout.json')), hall = readHall(layout, { names: namesOf({ projects }) }), offers = offersOf();

test('each game has its machine, each machine its game and an existing project page', () => {
  const games = hall.places.filter((place) => place.kind === 'game'); assert.deepEqual(games.map((place) => place.game).sort(), PLAYS.map((play) => play.key).sort());
  for (const place of games) { const play = findPlay(place.game); assert.equal(placeOfGame(hall, place.game), place, place.game); assert.equal(place.name, play.sign); assert.equal(place.key, play.project); assert.ok(Object.hasOwn(projects, place.key), place.key); }
});
test('an exhibit without a game opens its project page; the résumé opens the reader', () => {
  const shown = hall.places.filter((place) => place.kind === 'display'); assert.deepEqual(shown.map((place) => place.key).sort(), ['aura', 'ftc', 'jacket', 'seat']);
  for (const place of shown) { assert.ok(Object.hasOwn(projects, place.key)); assert.ok(place.name && place.line && place.line !== place.name, place.name); assert.deepEqual(offers(place).map((one) => one.what), ['project']); }
  assert.deepEqual(hall.places.filter((place) => place.kind === 'resume').map((place) => offers(place)[0].what), ['resume']);
});
test('a finished game offers Play, then its project; one that is not says so and offers its project', () => {
  for (const place of hall.places.filter((one) => one.kind === 'game')) { const { ready, line } = findPlay(place.game); assert.deepEqual(offers(place).map((one) => one.what), ready ? ['play', 'project'] : ['project']); assert.equal(place.line === line, ready); assert.ok(ready || /being built/.test(place.line)); }
});
test('all projects of the site stand in the hall but the two that were taken off, and each has a place one can come back to', () => {
  for (const key of Object.keys(projects)) assert.equal(!!placeOfProject(hall, key), !['ansysCfd', 'formlabs'].includes(key), key); assert.equal(placeOfProject(hall, 'jacket').kind, 'display'); assert.equal(placeOfProject(hall, 'steering').id, 'cone-rush'); assert.equal(placeOfProject(hall, 'nothing'), null);
});
