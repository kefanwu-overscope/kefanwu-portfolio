// The clock (reading-pace-all-20261228, project-model-tour-clock-20270112.js): the owner wanted the other tours as readable as steering's. Every
// caption of every tour, a beat's second words with it, stands in full for at least 1 s and a third of a second a word.
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTimeline, captionWindows, clockStep, loadTour, playedLength, playedTime, trackLayout, trackTime, trackTimeAt, writtenTime, TOUR_MODULES, CAPTION_IN, CAPTION_OUT, CAPTION_STAGGER } from '../../project-model-tour-20261221.js';
import { CLOCKS } from '../../project-model-tour-clock-20270112.js';

const tours = new Map(await Promise.all(Object.keys(TOUR_MODULES).map(async (key) => { const tour = await loadTour(key); return [key, { tour, timeline: buildTimeline(tour) }]; })));
const near = (a, b, tolerance, label) => assert(Math.abs(a - b) <= tolerance, `${label}: ${a} differs from ${b}`);
const count = (item) => { const say = item?.text ?? item; return typeof say === 'string' ? say.trim().split(/\s+/).length : 0; };
// A window's own words (the engine's wordsOf, and `then`: another line under the same title).
const words = (beat, k) => (!k ? beat : k === 2 ? beat.last : beat.again ? { ...beat.again } : { title: beat.title, line: beat.then?.line ?? beat.line, evidence: beat.evidence });
const reading = ({ timeline }) => timeline.beats.flatMap((beat) => captionWindows(beat).map(([a, b], k) => {
  const said = words(beat, k), lines = count(said.evidence) ? 2 : 1;
  return { id: `${beat.id}${['', ' (second words)', ' (third words)'][k]}`, shown: playedTime(timeline, b - CAPTION_OUT) - playedTime(timeline, a + CAPTION_IN + lines * CAPTION_STAGGER), needed: 1 + (count(said.title) + count(said.line) + count(said.evidence)) / 3 };
}));

test('All 15 tours: every caption stands in full for 1 s and a third of a second a word', () => {
  assert.equal(tours.size, 15);
  for (const [key, entry] of tours) for (const { id, shown, needed } of reading(entry)) {
    assert(shown >= needed - 1e-9, `${key} ${id}: ${shown.toFixed(2)} s, needs ${needed.toFixed(2)}`);
  }
});

test('The clocked tours say at most 21 words at a time, vineRobot\'s 5 psi line with its qualifier among them; a phone never has more to read', () => {
  for (const [key, { tour, timeline }] of tours) if (tour.clock) for (const beat of timeline.beats) {
    const narrow = count(beat.phoneTitle ?? beat.title) + count(beat.phoneLine ?? beat.line) + count(beat.evidence), wide = count(beat.title) + count(beat.line) + count(beat.evidence);
    assert(wide <= 21 && narrow <= wide, `${key} ${beat.id}: ${wide} words, ${narrow} on a phone`);
  }
});

test('Aura, steering and jacket have no clock: a step is the frame\'s own time, the segments and seeks as written', () => {
  for (const key of ['aura', 'steering', 'jacket']) {
    const { tour, timeline } = tours.get(key);
    assert.equal(CLOCKS[tour.id], undefined); assert.equal(tour.clock, undefined); assert.equal(timeline.clock, undefined); assert.equal(playedLength(timeline), timeline.duration);
    for (let t = 0; t < timeline.duration; t += 0.37) assert.equal(clockStep(timeline, t, 1 / 60), t + 1 / 60);
  }
});

test('A clock never runs faster than written, only where words stand, and there and back is exact', () => {
  for (const [key, { tour, timeline }] of tours) {
    if (!tour.clock) continue;
    for (const [id, keys] of Object.entries(tour.clock)) {
      const beat = timeline.beats.find((item) => item.id === id), windows = captionWindows(beat);
      assert(keys[0][0] >= windows[0][0] - beat.start - 0.01 && keys.at(-1)[0] <= windows.at(-1)[1] - beat.start + 0.01, `${key} ${id}: outside its words`);
      assert(keys.every(([, factor]) => factor >= 1 && factor <= 8), `${key} ${id}`);
    }
    let t = 0, frames = 0;
    for (; t < timeline.duration; frames += 1) { const next = clockStep(timeline, t, 1 / 60); assert(next > t && next - t <= 1 / 60 + 1e-9, `${key} at ${t}`); t = next; }
    near(frames / 60, playedLength(timeline), 0.05, `${key}: as long as it says`);
    for (let k = 0; k <= 500; k++) { const at = timeline.duration * k / 500; near(writtenTime(timeline, playedTime(timeline, at)), at, 1e-6, `${key} at ${at}`); }
    // The timeline's segments are as long as their beats play, and a point on it is the time it stands for.
    for (const group of trackLayout(timeline)) {
      const edges = group.beats.map((segment) => [segment.from * 1000, segment.to * 1000]);
      for (const f of [0, 0.2, 0.5, 0.83]) near(trackTimeAt(timeline, group, edges, f * 1000), trackTime(group, f), 1e-6, `${key} at ${f}`);
      for (const segment of group.beats) near(trackTime(group, segment.from), timeline.beats[segment.index].start, 1e-5, `${key}: a segment's start`);
    }
  }
  assert.throws(() => buildTimeline({ ...tours.get('ftc').tour, clock: { nowhere: [[0, 1], [1, 1]] } }), /not there/);
  assert.throws(() => buildTimeline({ ...tours.get('ftc').tour, clock: { drive: [[0, 1], [1, 0.5], [2, 1]] } }), /never faster/);
});
