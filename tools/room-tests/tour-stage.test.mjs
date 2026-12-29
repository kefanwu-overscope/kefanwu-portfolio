// The stage of each tour (project-tour-stage-20270118.js): its light, its metals' finishes, the shade in its gaps and its soft edge.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { buildTimeline, lightAt, loadTour, tourConflicts, TOUR_MODULES } from '../../project-model-tour-20261221.js';
import { createFinishes, createWatch, edgeShares, presence, staged, STAGES, FADE } from '../../project-tour-stage-20270118.js';

const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');
const keys = Object.keys(STAGES), tours = new Map(await Promise.all(Object.keys(TOUR_MODULES).map(async (key) => [key, await loadTour(key)])));
const base = { softbox: 0, sheen: 0, turn: 0, tilt: 0, roll: 0, room: 0, environment: 1, key: 1, fill: 1, sky: 1 };

test('Every entry is a tour\'s; AURA and Javelin are left as they are, whatever is written for them', () => {
  for (const key of keys) assert(key in TOUR_MODULES, key);
  for (const key of ['aura', 'javelin']) {
    assert(!STAGES[key]?.light && !STAGES[key]?.occlusion, key);
    assert.equal(staged(tours.get(key), { [key]: { occlusion: { strength: 1 } } }, []), tours.get(key));
  }
});

test('A tour without an entry, and one whose entry is off, is the very same tour', () => {
  for (const [key, tour] of tours) if (!(key in STAGES)) assert.equal(tour.stage, undefined, key);
  const plain = { key: 'ftc', beats: [{ id: 'a', duration: 5 }] }, entry = { ftc: { light: { strips: [] }, occlusion: { strength: 1 }, edge: { top: 10 } } };
  assert.equal(staged(plain, { ftc: { ...entry.ftc, on: false } }, []), plain);
  assert.equal(staged(plain, entry, ['off']), plain);
  assert.equal(staged(plain, {}, []), plain);
  assert.equal(staged(plain, entry, ['no-light', 'no-occlusion', 'no-edge']), plain);
  const own = { ...plain, light: { strips: [] } };
  assert.equal(staged(own, { ftc: { light: { strips: [] } } }, []), own, 'a tour\'s own light is kept');
});

test('No stage light and no shade in the first and the last picture, which are the cover', () => {
  for (const key of keys) {
    const tour = tours.get(key), timeline = buildTimeline(tour);
    assert.deepEqual(tourConflicts(timeline), [], key);
    for (const t of [0, 0.35, timeline.duration - 0.15, timeline.duration]) {
      if (STAGES[key].light && timeline.light) for (const [name, value] of Object.entries(lightAt(timeline, t) || {})) if (name !== 'roll') assert(Math.abs(value - base[name]) < 1e-9, `${key} ${name} at ${t}: ${value}`);
      if (tour.stage?.amount) assert(tour.stage.amount(t) < 1e-9, `${key} at ${t}`);
    }
  }
});

test('Light and shade have no step anywhere, and each beat its own share', () => {
  for (const key of keys) {
    const tour = tours.get(key), timeline = buildTimeline(tour);
    let light = null, shade = null;
    for (let t = 0; t <= timeline.duration; t += 1 / 60) {
      const now = STAGES[key].light && timeline.light ? lightAt(timeline, t) || base : null, amount = tour.stage?.amount?.(t);
      if (light && now) for (const name of Object.keys(now)) if (name !== 'roll' || light.softbox > 0.01) assert(Math.abs((now[name] ?? 0) - (light[name] ?? 0)) < 0.08, `${key} ${name} at ${t.toFixed(2)}`);
      if (shade !== null && amount !== undefined) assert(Math.abs(amount - shade) < 0.08, `${key} shade at ${t.toFixed(2)}`);
      light = now; shade = amount ?? null;
    }
    for (const beat of timeline.beats) {
      const share = STAGES[key].occlusion?.beats?.[beat.id] ?? 1, middle = (beat.start + beat.end) / 2;
      if (tour.stage?.amount && beat.end - beat.start > 3.2) assert(Math.abs(tour.stage.amount(middle) - share) < 1e-9, `${key} ${beat.id}`);
      if (tour.stage?.amount && share === 0) for (const t of [beat.start + 1e-6, beat.end - 1e-6]) assert(tour.stage.amount(t) < 1e-6, `${key} ${beat.id}: none for all of it`);
      if (STAGES[key].light?.rest?.includes(beat.id)) assert.equal(lightAt(timeline, middle)?.softbox ?? 0, 0, `${key} ${beat.id}: the page's own light`);
    }
    for (const id of [...Object.keys(STAGES[key].occlusion?.beats || {}), ...(STAGES[key].light?.rest || [])]) assert(timeline.beats.some((beat) => beat.id === id), `${key}: no beat ${id}`);
  }
});

test('What is written down is within what was found to work, and names things that are there', () => {
  const page = read('project-case-3d.js');
  for (const [key, { light, finishes = [], occlusion, edge }] of Object.entries(STAGES)) {
    if (light) {
      assert(light.strips.length <= 6, key);
      // (brighter than this and white parts lose their shape: environment 1.7 did)
      assert((light.level.environment ?? 1) <= 1.3 && (light.level.softbox ?? 0.9) <= 1, key);
      for (const strip of light.strips) assert(strip.level <= 6 && strip.at.length === 3 && strip.long.length === 3, key);
    }
    if (occlusion) assert(occlusion.strength > 0 && occlusion.strength <= 0.9 && occlusion.radius > 0, key);
    if (edge) {
      const { beats } = tours.get(key), sides = edgeShares(edge, beats), last = beats.reduce((sum, beat) => sum + beat.duration, 0);
      assert(sides.length, key);
      for (const { side, at } of sides) { assert(edge[side] <= 160, `${key} ${side}`); for (const t of [-1, 0, 0.35, last - 0.15, last]) assert(at(t) < 1e-9, `${key} ${side} at ${t}`); }
      for (const [id, words] of Object.entries(edge.beats || {})) { assert(beats.some((beat) => beat.id === id), `${key}: no beat ${id}`); for (const side of words.split(' ')) assert(edge[side] > 0, `${key} ${id}: ${side} has no size`); }
    }
    // (a project may have an older package for its pinned story: the tour's is the one the index names, or the page's own listing)
    const files = [...page.matchAll(new RegExp(`${key}: '(assets/studio-motion/[^']+\\.json)'`, 'g'))].map((own) => own[1]), listed = JSON.parse(read('assets/studio-motion/index.json')).projects?.[key]?.manifest;
    if (listed) files.push(`assets/studio-motion/${listed}`);
    if (!finishes.length) continue;
    const text = files.map(read).join('') + readdirSync(new URL('../../', import.meta.url)).filter((name) => (/^studio-(finishes|inspector|white).*\.js$/.test(name) || name.startsWith(`project-model-tour-${key}-`))).map(read).join('');
    for (const finish of finishes) {
      assert(finish.of?.length || finish.parts?.length, key);
      assert((finish.roughness ?? 0.5) >= 0.04 && (finish.metalness ?? 1) <= 1, key);
      for (const name of finish.of || []) assert(text.includes(name), `${key}: no material ${name}`);
      for (const name of finish.parts || []) assert(text.includes(`"${name}"`), `${key}: no part ${name}`);
    }
  }
});

test('A finish comes with the light and leaves the material\'s own numbers behind; a shared material is copied for a part of its own', () => {
  class Colour { constructor(r, g, b) { Object.assign(this, { r, g, b }); } clone() { return new Colour(this.r, this.g, this.b); } copy(o) { return Object.assign(this, { r: o.r, g: o.g, b: o.b }); } multiplyScalar(s) { this.r *= s; this.g *= s; this.b *= s; return this; } setRGB(r, g, b) { Object.assign(this, { r, g, b }); } }
  let made = 0;
  const steel = (name) => ({ name, uuid: name, roughness: 0.4, metalness: 0.6, envMapIntensity: 1, color: new Colour(0.5, 0.5, 0.5), userData: {}, dispose() {} });
  const shared = steel('Chrome'), parts = [{ name: 'plate', object: { material: shared } }, { name: 'knob', object: { material: shared } }, { name: 'wood', object: { material: steel('Walnut') } }];
  const finishes = createFinishes([{ of: ['Chrome'], roughness: 0.06, metalness: 1 }, { parts: ['plate'], roughness: 0.25, tone: 0.5 }, { of: ['Nothing'], roughness: 0.1 }], (material) => { made += 1; return { ...steel(material.name), uuid: 'copy' }; });
  finishes.apply(parts, 0); finishes.apply(parts, 0);
  assert.equal(parts[1].object.material.roughness, 0.4);
  finishes.apply(parts, 1);
  assert(Math.abs(parts[1].object.material.roughness - 0.06) < 1e-12 && parts[1].object.material.metalness === 1);
  assert(parts[0].object.material !== shared && Math.abs(parts[0].object.material.roughness - 0.25) < 1e-12 && parts[0].object.material.color.r === 0.25);
  assert.equal(parts[2].object.material.roughness, 0.4);
  finishes.apply(parts, 0);
  assert.equal(parts[1].object.material.roughness, 0.4); assert.equal(parts[0].object.material.color.r, 0.5);
  assert.equal(made, 1);
  assert.deepEqual(finishes.missing().map((finish) => finish.of), [['Nothing']]);
});

test('Slow frames put the shade out over time, not at once, and for good; a pause or one long wait does not', () => {
  const run = (gaps) => { const watch = createWatch(); let now = 0; const levels = [watch.frame(0) || watch.level]; for (const gap of gaps) { if (gap === null) watch.frame(null); else { now += gap; watch.frame(now); } levels.push(watch.level); } return { watch, levels }; };
  assert.equal(run(Array(400).fill(16.7)).watch.off, false);
  assert.equal(run(Array.from({ length: 400 }, (_, i) => (i % 9 ? 16.7 : 60))).watch.off, false, 'a slow frame now and then');
  assert.equal(run([...Array(20).fill(16.7), 3000, null, ...Array(20).fill(16.7)]).watch.off, false);
  assert.equal(run(Array(9).fill(250)).watch.off, true, 'a very slow device does not wait for all the samples');
  assert.equal(run([...Array(30).fill(16.7), 250, 250, 250]).watch.off, false, 'three long waits after good frames');
  const slow = run(Array(120).fill(40));
  assert.equal(slow.watch.off, true); assert.equal(slow.watch.level, 0);
  const steps = slow.levels.slice(1).map((level, i) => slow.levels[i] - level);
  assert(Math.max(...steps) < 0.13 && Math.min(...steps) >= 0, `largest step ${Math.max(...steps)}`);
  assert(steps.filter((step) => step > 0).length >= FADE * 1000 / 40 - 3);
});

test('presence: nothing before the start, all of it between, and never above a beat\'s own share', () => {
  const at = presence([{ id: 'a', duration: 4 }, { id: 'b', duration: 4 }, { id: 'c', duration: 4 }], { b: 0.25 });
  assert.equal(at(0), 0); assert.equal(at(12), 0); assert.equal(at(3), 1); assert.equal(at(6), 0.25); assert.equal(at(4), 0.25); assert.equal(at(7.99), 0.25); assert.equal(at(9), 1);
});
