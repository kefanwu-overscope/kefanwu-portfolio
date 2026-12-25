// The scanner tour's live calibration and live scan (project-model-tour-scanner-live-20261224.js) in Node: the numbers read from the page's
// two figures, left and right against the ring, the newest cell always under the beam, the marks in step with the target, both complete at
// their beat's still picture, exact seeking both ways, and the room each takes on wide and narrow stages.
// The Chrome side: tools/hero-tests/model-tour-scanner.test.cjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { TOUR } from '../../project-model-tour-scanner-20261223.js';
import { toolkit } from '../../project-model-tour-toolkit-20261223.js';
import { CALIBRATED, CELLS, FIELD, LEVELS, RASTER, STOPS, cellShown, colourAt, levelAt, liveRoom, marksAt, middleOf, pictureLevels, rasterKeys, scanAt } from '../../project-model-tour-scanner-live-20261224.js';
import { ERRORS, SURFACE } from '../../project-model-tour-scanner-scan-20261224.js';
import { LENS_LEVEL, OBJECT, objectAt } from '../../project-model-tour-scanner-rig-20261223.js';
import { TRAVEL, UNITS_PER_MM, toModel } from '../../studio-scanner-motion-20261223.js';
import { channelsAt, rig, state, timeline } from '../model-tour/scanner-tour/stage.mjs';

const read = (name) => readFileSync(new URL(`../../${name}`, import.meta.url), 'utf8');
const beatOf = (id) => timeline.beats.find((beat) => beat.id === id), poseAt = (t) => rig.pose(state, { channels: channelsAt(t), t });
// (a point of the model's back in the CAD's millimetres)
const O = toModel([0, 0, 0]), inCad = ([x, y, z]) => [(x - O[0]) / UNITS_PER_MM, (z - O[2]) / UNITS_PER_MM, -(y - O[1]) / UNITS_PER_MM];
const calibration = beatOf('calibration'), raster = beatOf('raster'), made = beatOf('reconstruction');
const each = (rows, columns, use) => { for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) use(column, row); };

test('No picture is pasted on the stage: the two figures stay in the gallery, their numbers are drawn', () => {
  for (const { id, overlays } of timeline.beats) for (const { kind, src } of overlays) assert(kind !== 'figure' && !src, id);
  const gallery = read('project-data.js');
  for (const file of ['assets/scanner-live-2.webp', 'assets/scanner-live-6.webp']) assert(gallery.includes(file), file);
  assert(!/webp/.test(read('project-model-tour-scanner-live-20261224.js').replace(/^\/\/.*$/gm, '')));
  assert.match(read('project-model-tour-scanner-scan-20261224.js'), /NOT the scanner's raw readings/);
});

test('The surface as read: one flat ground, dark where the ring is, its colours the figure\'s own scale', () => {
  assert.equal(LEVELS.length, SURFACE.columns * SURFACE.rows);
  assert(LEVELS.filter((v) => Math.abs(v - SURFACE.ground) <= 4).length > 0.45 * LEVELS.length);
  assert.deepEqual([colourAt(0), colourAt(255)], [[68, 1, 84], [253, 231, 37]]);
  assert(Math.abs(SURFACE.wide - 131) < 1.5 && Math.abs(SURFACE.high - 158) < 1.5, 'the axes\' millimetres, not the page\'s square');
});

test('Left is left: wherever the beam meets the ring\'s card the picture is dark, and it does not fit the ring turned over', () => {
  const sameAs = (way) => { let both = 0, any = 0, pale = 0, card = 0;
    for (let y = 1; y < SURFACE.high; y += 2) for (let x = 1; x < SURFACE.wide; x += 2) {
      const across = LENS_LEVEL[0] + FIELD.across + x, up = LENS_LEVEL[1] + FIELD.lift + y, on = objectAt(way * (OBJECT.x - across), up), dark = levelAt(x, y) < 150;
      card += on; pale += on && levelAt(x, y) > 200; both += on && dark; any += on || dark;
    }
    return { overlap: both / any, pale: pale / card }; };
  const seen = sameAs(1), turned = sameAs(-1);
  assert(seen.pale < 0.004, `${(100 * seen.pale).toFixed(1)} % of the card is pale in the picture`); assert(seen.overlap > 0.66 && seen.overlap > turned.overlap + 0.04, `${seen.overlap.toFixed(3)} against ${turned.overlap.toFixed(3)}`);
});

test('The raster starts low at the right of the picture, crosses, steps up and crosses back, slowly at first, inside the travel', () => {
  const { across, lift, scan, end } = rasterKeys(), starts = Array.from({ length: RASTER.rows }, (unused, row) => scan.find(([, v]) => v >= row)[0]), long = starts.map((t, row) => (starts[row + 1] ?? end) - t);
  assert(across[0][1] < across[3][1] && lift[0][1] < lift.at(-1)[1]); assert.equal(scan.at(-1)[1], RASTER.rows);
  assert(long.slice(0, 5).every((t, row) => !row || t < long[row - 1]) && long[0] > 3 * long.at(-1) && long[0] >= 1.4, long.map((t) => t.toFixed(2)).join(' '));
  for (const [, x] of across) assert(x >= TRAVEL.across[0] + 2 && x <= TRAVEL.across[1]); for (const [, y] of lift) assert(y >= TRAVEL.lift[0] && y <= TRAVEL.lift[1]);
  assert(raster.start + end < raster.holdTime, 'whole before the beat\'s still picture');
});

test('The newest cell is the one the beam is on, at every moment, and nothing ahead of it is there', () => {
  let row = -1, cells = 0;
  for (let t = raster.start + RASTER.start; t < raster.start + rasterKeys().end - 0.001; t += 0.011) {
    const { scan } = channelsAt(t), at = scanAt(scan), [x, y] = inCad(rig.points.plane(state, poseAt(t)));
    assert(Math.abs(x - (LENS_LEVEL[0] + FIELD.across + at.x)) < 0.4, `across at ${(t - raster.start).toFixed(2)}: ${(x - LENS_LEVEL[0] - FIELD.across).toFixed(2)} and ${at.x.toFixed(2)}`);
    // (while the gantry steps up the beam and the frame go up together, each with its own ease)
    assert(Math.abs(y - (LENS_LEVEL[1] + FIELD.lift + at.y)) < (at.up > 0 ? 1.2 : 0.4), `up at ${(t - raster.start).toFixed(2)}: ${(y - LENS_LEVEL[1] - FIELD.lift).toFixed(2)} and ${at.y.toFixed(2)}`);
    assert(at.row >= row); row = at.row;
    if (!at.up) assert(cellShown(Math.round(at.column), at.row, scan) > 0.15, 'the cell under the beam');
    let there = 0;
    each(RASTER.rows, RASTER.columns, (column, line) => { const shown = cellShown(column, line, scan), ahead = line > at.row ? line - at.row > 1 || !at.up : line === at.row && (line % 2 ? at.column - column : column - at.column) > 0.8; there += shown; if (ahead) assert.equal(shown, 0, `${column}, ${line} before the beam`); });
    assert(there >= cells - 1e-9); cells = there;
  }
  assert(cells > RASTER.rows * RASTER.columns - 1.01);
  each(RASTER.rows, RASTER.columns, (column, line) => assert.equal(cellShown(column, line, RASTER.rows), 1));
});

test('The cells are the published surface taken at a coarse raster, and the finished picture is that surface', () => {
  const [w, h] = [2 * RASTER.columns, 2 * RASTER.rows], cells = pictureLevels(w, h, 0), whole = pictureLevels(w, h, 1);
  each(RASTER.rows, RASTER.columns, (column, row) => assert.equal(CELLS[row][column], levelAt(...middleOf(column, row))));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    assert(Math.abs(cells[j * w + i] - CELLS[RASTER.rows - 1 - (j >> 1)][RASTER.columns - 1 - (i >> 1)]) < 1e-3);
    assert(Math.abs(whole[j * w + i] - levelAt((1 - (i + 0.5) / w) * SURFACE.wide, (1 - (j + 0.5) / h) * SURFACE.high)) < 1e-3);
  }
  // (and it gets there without a step)
  let was = cells; for (let k = 1; k <= 60; k++) { const now = pictureLevels(w, h, k / 60); assert(now.every((v, i) => Math.abs(v - was[i]) < 24), `${k}`); was = now; }
  const overlay = made.overlays.find(({ kind }) => kind === 'scan'); assert(made.start + overlay.melt[1] < made.holdTime && made.holdTime < overlay.out[0]);
});

test('The marks are the published plot\'s, and what the sentence says of them holds', () => {
  assert.deepEqual(STOPS.map(({ distance, before, after }) => [distance, before, after]), ERRORS.map((row) => [...row])); assert.equal(ERRORS.length, 14);
  for (const [distance, before, after] of ERRORS) { assert(after < before, `${distance} cm`); if (distance >= 30) assert(after < 3, `${distance} cm`); }
  const gain = ([, before, after]) => before - after, mean = (list) => list.reduce((sum, row) => sum + gain(row), 0) / list.length; assert(mean(ERRORS.filter(([d]) => d < 30)) > mean(ERRORS.filter(([d]) => d >= 30)));
});

test('Each pair of marks comes when the target stands at its distance, and the plot is whole in the still picture', () => {
  STOPS.forEach((stop, i) => {
    const { targetAt, target } = channelsAt(calibration.start + stop.at + 1e-4); assert.equal(target, 1); assert(Math.abs(targetAt - 10 * stop.distance) < 0.05, `${stop.distance} cm: ${targetAt}`);
    const lens = inCad(rig.points.lens(state, poseAt(calibration.start + stop.at + 1e-4))), spot = inCad(rig.points.spot(state, poseAt(calibration.start + stop.at + 1e-4))); assert(Math.abs(spot[2] - lens[2] - (10 * stop.distance - 4)) < 7 + 0.004 * 10 * stop.distance, `the beam ends on the target at ${stop.distance} cm: ${(spot[2] - lens[2]).toFixed(1)}`);
    assert.deepEqual([marksAt(stop, stop.at).before, marksAt(stop, stop.at).after], [0, 0]);
    const end = marksAt(stop, stop.at + 0.45); assert.deepEqual([end.before, end.after, end.value], [1, 1, stop.after]);
    if (i) assert(stop.at > STOPS[i - 1].at);
  });
  assert(calibration.start + CALIBRATED < calibration.holdTime - 1); const { draw, out } = calibration.overlays.find(({ kind }) => kind === 'errors'); assert(draw[1] < calibration.holdTime && out[0] > calibration.holdTime);
});

test('Seeking is exact both ways', () => {
  const picture = (t) => { const c = channelsAt(t), cells = []; each(RASTER.rows, RASTER.columns, (column, row) => cells.push(cellShown(column, row, c.scan))); return JSON.stringify([c.scan, c.targetAt, scanAt(c.scan), cells, STOPS.map((stop) => marksAt(stop, t - calibration.start))]); };
  const times = Array.from({ length: 160 }, (unused, i) => calibration.start + (made.end - calibration.start) * ((i * 61) % 160) / 160), once = times.map(picture);
  assert.deepEqual([...times].reverse().map(picture).reverse(), once);
});

test('The room each takes: beside the model on a wide stage, under the scene on a phone, inside the stage everywhere', () => {
  const wide = (width, height, captionX = 56) => { const pad = Math.max(14, Math.min(28, height * 0.04)); return { width, height, zone: { x: 56, y: pad, width: width - 112, height: height - 2 * pad, caption: Math.min(330, 0.26 * width), gap: Math.round(Math.max(40, Math.min(72, width * 0.04))), gutter: 56, captionX } }; };
  const phone = (width, height) => { const pad = Math.max(14, Math.min(28, height * 0.04)); return { width, height, zone: { x: pad, y: pad, width: width - 2 * pad, height: height - 2 * pad, caption: 0, left: 20 } }; };
  for (const stage of [wide(1024, 416), wide(1280, 448), wide(1440, 548, 136), wide(1486, 398, 264), wide(1920, 728, 250), phone(390, 480), phone(320, 250), phone(768, 600)]) for (const panel of ['errors', 'scan', 'picture']) {
    const room = liveRoom({ camera: { panel } }, stage), { x, y, w, h } = room.panel, at = `${stage.width}x${stage.height} ${panel}`;
    assert(x >= 0 && y >= 0 && x + w <= stage.width && y + h <= stage.height + 0.5, `${at}: ${JSON.stringify(room.panel)}`);
    if (panel !== 'errors') { assert(Math.abs(w / h - SURFACE.wide / SURFACE.high) < 0.02, `${at}: its shape`); assert(h >= 150, `${at}: ${h} px high`); }
    if (stage.zone.caption) { assert(x >= stage.zone.captionX + stage.zone.caption + stage.zone.gap - 1); if (panel !== 'errors') assert(room.right && x + w >= stage.width - 58); continue; }
    assert(room.rest.y >= 0 && room.rest.y + room.rest.height <= stage.height);
    if (stage.height >= 330) assert(room.rest.y + room.rest.height <= y, `${at}: the scene above`);
  }
  assert.equal(liveRoom({ camera: {} }, phone(390, 480)), null); assert.equal(liveRoom({ camera: { panel: 'chart' } }, phone(390, 480)), null);
});

test('The tour hands the engine the further tools with these two added; the beats without them are the toolkit\'s alone', () => {
  assert.deepEqual(Object.keys(TOUR.toolkit).sort(), Object.keys(toolkit).sort());
  for (const beat of TOUR.beats) if (!(beat.overlays || []).some(({ kind }) => kind === 'errors' || kind === 'scan')) { assert.deepEqual(TOUR.toolkit.strings(beat), toolkit.strings(beat)); assert.deepEqual(TOUR.toolkit.say(beat), toolkit.say(beat)); }
  assert.deepEqual(TOUR.toolkit.say(TOUR.beats.find(({ id }) => id === 'calibration')), ['LiDAR percentage error before and after calibration']);
});
