// A beat's pace (reading-pace-20261227, project-model-tour-pace-20270111.js). The owner: the steering tour played slightly too fast to read its words.
// The rule: a caption stands in full (its fades left out) for at least 1 s and a third of a second a word. What must be read in the picture is
// sampled from the engine, not from the pace: the four free-play values, the sheared screws, the seated ones.
import assert from 'node:assert/strict';
import test from 'node:test';
import { buildTimeline, cameraMoves, captionAt, channelAt, explodeAt, fieldAt, lightAt, overlayDraw, tourConflicts, wheelAt, CAPTION_IN, CAPTION_OUT, CAPTION_STAGGER } from '../../project-model-tour-20261221.js';
import { STEERING_TOUR } from '../../project-model-tour-steering-20261221.js';
import { TOUR as VINE } from '../../project-model-tour-vineRobot-20261221.js';
import { fullyShown, pacedBeat, paceBeats, paceMap, playedAt, readingTime, wordCount } from '../../project-model-tour-pace-20270111.js';

const timeline = buildTimeline(STEERING_TOUR), of = (id) => timeline.beats.find((beat) => beat.id === id), fades = { fadeIn: CAPTION_IN, fadeOut: CAPTION_OUT, stagger: CAPTION_STAGGER };
const near = (a, b, tolerance, label) => assert(Math.abs(a - b) <= tolerance, `${label}: ${a} differs from ${b}`);
// The longest stretch of a beat (s) in which `on` holds, by looking every 10 ms.
const longest = (beat, on) => { let best = 0, from = null; for (let t = beat.start; t <= beat.end; t += 0.01) { if (on(t)) { from ??= t; best = Math.max(best, t - from); } else from = null; } return best; };
const moves = cameraMoves(timeline), still = (t) => !moves.some(([a, b]) => t > a + 1e-6 && t < b - 1e-6);

test('Every beat of the steering tour gives its words 1 s and a third of a second a word, all of them in full; Design in at most 82 s', () => {
  for (const beat of timeline.beats) assert(fullyShown(beat, fades) >= readingTime(beat) - 1e-9, `${beat.id}: ${fullyShown(beat, fades).toFixed(2)} s for ${wordCount(beat)} words, needs ${readingTime(beat).toFixed(2)}`);
  // (fullyShown is what the engine draws)
  const ripple = of('ripple'), whole = longest(ripple, (t) => { const c = captionAt(timeline, t); return c.index === ripple.index && c.parts.slice(0, ripple.evidence ? 3 : 2).every((part) => part.opacity >= 0.999); });
  near(whole, fullyShown(ripple, fades), 0.12, 'the ripple words, as drawn');
  assert(timeline.beats[8].start <= 82, `Design ${timeline.beats[8].start.toFixed(2)} s`);
  assert.deepEqual(tourConflicts(timeline), []);
});

test('The free play: each of the four values stands whole for 2 s with the view still; the sheared screws, and the seated ones under their field, for 2.5 s', () => {
  // (clear-order-20261228: what was measured is the finale's; the screws on their flats the fatigue beat's)
  for (const [id, words] of [['freeplay', 'Mk.7 new, 5°'], ['freeplay', 'Mk.7 after approximately 40 km, 10°'], ['freeplay', 'Goal, 2°'], ['validation', 'Measured, about 1°']]) {
    const beat = of(id), mark = beat.overlays.find((overlay) => overlay.label?.text === words), stood = longest(beat, (t) => overlayDraw(mark, t, beat) >= 0.999 && still(t));
    assert(stood >= 1.99, `${words}: ${stood.toFixed(2)} s`);
  }
  const shear = of('shear'), fatigue = of('fatigue'), at = (name, t) => channelAt(timeline, t, name);
  const sheared = longest(shear, (t) => at('mk7Slip', t) >= 0.999 && at('mk7Joint', t) >= 0.999 && at('mk7Clear', t) >= 0.999 && still(t)), seated = longest(fatigue, (t) => at('fatigue', t) >= 0.999 && fieldAt(timeline, t, { key: 'screwField' }).sweep >= 0.999 && still(t));
  assert(sheared >= 2.49, `sheared: ${sheared.toFixed(2)} s`); assert(seated >= 2.49, `seated: ${seated.toFixed(2)} s`);
});

test('Where a Design beat but the opening is slower than 1.6 its picture is finished: no part, field, mark or view moves', () => {
  for (const { id } of timeline.beats.slice(1, 8)) {
    const beat = of(id); if (!Array.isArray(beat.paced)) continue; // (the beats of clear-order-20261228 are written in the seconds they play)
    beat.paced.slice(1).forEach(([b, played], k) => {
      const [a, before] = beat.paced[k];
      if ((played - before) / (b - a) <= 1.6) return;
      const seen = (t) => JSON.stringify([wheelAt(timeline, t), explodeAt(timeline, t), fieldAt(timeline, t), fieldAt(timeline, t, { key: 'screwField' }), beat.overlays.map((overlay) => overlayDraw(overlay, t, beat)), channelAt(timeline, t, 'fatigue')]);
      const from = beat.start + before + 1e-6, to = beat.start + played - 1e-6;
      for (let n = 0; n <= 40; n++) { const t = from + (to - from) * n / 40; assert.equal(seen(t), seen(from), `${id} at ${(t - beat.start).toFixed(2)} s`); assert(still(t), `${id}: the view`); }
    });
  }
});

test('One factor is the same beat, slower: every sampler gives at 1.3 t what it gave at t; a beat without a pace is the same object', () => {
  const at = 1.3, slow = buildTimeline({ ...STEERING_TOUR, beats: STEERING_TOUR.beats.map(({ paced, ...beat }) => pacedBeat({ ...beat, pace: at })) });
  near(slow.duration, timeline.duration * at, 1e-3, 'the whole');
  const parts = (tour, t) => { const out = explodeAt(tour, t); return out && { ...out, key: '' }; }; // (its key is a cache's, the numbers as text)
  const names = [...new Set(timeline.beats.flatMap((beat) => Object.keys(beat.channels || {})))];
  const same = (a, b, label) => { if (typeof a === 'number') near(a, b, 2e-3 * Math.max(1, Math.abs(a)), label); else if (a && typeof a === 'object') { assert.deepEqual(Object.keys(a), Object.keys(b ?? {}), label); for (const key of Object.keys(a)) same(a[key], b[key], `${label}.${key}`); } else assert.equal(a, b, label); };
  for (const [k, beat] of timeline.beats.entries()) for (let n = 1; n < 40; n++) {
    const local = beat.duration * n / 40 + 0.0013, t = beat.start + local, s = slow.beats[k].start + local * at, label = `${beat.id} ${local.toFixed(3)}`;
    same(wheelAt(timeline, t), wheelAt(slow, s), `${label} wheel`); same(parts(timeline, t), parts(slow, s), `${label} explode`); same(lightAt(timeline, t), lightAt(slow, s), `${label} light`);
    for (const key of ['field', 'screwField']) same(fieldAt(timeline, t, { key }), fieldAt(slow, s, { key }), `${label} ${key}`);
    for (const name of names) same(channelAt(timeline, t, name), channelAt(slow, s, name), `${label} ${name}`);
    (beat.overlays || []).forEach((overlay, j) => same(overlayDraw(overlay, t, beat), overlayDraw(slow.beats[k].overlays[j], s, slow.beats[k]), `${label} overlay ${j}`));
  }
  const slowMoves = cameraMoves(slow); assert.equal(slowMoves.length, moves.length);
  moves.forEach((move, k) => move.slice(0, 2).forEach((t, e) => near(slowMoves[k][e], t * at, 2e-3, `camera move ${k}`)));
  assert.equal(paceBeats(VINE.beats).every((beat, k) => beat === VINE.beats[k]), true); assert.equal(playedAt(VINE.beats[0], 3), 3);
  assert.equal(paceMap([[0, 0], [2, 3], [4, 4]])(3), 3.5); assert.throws(() => paceMap([[0, 0], [2, 3], [1, 4]]), /runs forward/);
});
