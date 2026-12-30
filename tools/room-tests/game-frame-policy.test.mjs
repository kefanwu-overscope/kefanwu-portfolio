import assert from 'node:assert/strict';
import test from 'node:test';
import { AdaptiveQuality, GpuFrameTimer } from '../../experience-quality.js';

test('resolution reaches the bounded 0.70 floor and stationary frames immediately restore full detail', () => {
  const quality = new AdaptiveQuality();
  const changes = [];
  let lastScale = 1;
  for (let now = 0; now <= 6000; now += 20) {
    const scale = quality.sample({ now, moving: true, frameMs: 25, frameBudgetMs: 1000 / 60 });
    assert(scale >= 0.70 && scale <= lastScale);
    if (scale !== lastScale) changes.push(now);
    lastScale = scale;
  }
  assert.equal(lastScale, 0.70);
  assert.equal(quality.minimumScale, 0.70);
  assert.equal(quality.getStats().atMinimumScale, true);
  assert.equal(changes.length, 5);
  for (let i = 1; i < changes.length; i++) assert(changes[i] - changes[i - 1] >= 700);
  for (let now = 6020; now <= 10000; now += 20) assert.equal(quality.sample({ now, moving: true, frameMs: 1 }), 0.70);
  assert.equal(quality.sample({ now: 10001, moving: false }), 1);
  assert.equal(quality.getStats().atMinimumScale, false);
  assert.equal(quality.reset(), 1);
  assert.equal(quality.getStats().samples, 0);
});

test('native cadence budgets avoid needless 60 Hz reductions and support rates through 240 Hz', () => {
  for (const hz of [60, 90, 120, 144, 165, 240]) {
    const quality = new AdaptiveQuality();
    for (let now = 0; now <= 1000; now += 10) {
      assert.equal(quality.sample({ now, moving: true, frameMs: 1000 / hz * 0.9, frameBudgetMs: 1000 / hz }), 1);
    }
    assert.equal(quality.getStats().budgetMs, 1000 / hz);
  }
  const quality = new AdaptiveQuality();
  for (let now = 0; now <= 420; now += 10) quality.sample({ now, moving: true, frameMs: 7.5, frameBudgetMs: 1000 / 144 });
  assert.equal(quality.getStats().scale, 0.96);
  const fast = new AdaptiveQuality();
  for (let now = 0; now <= 420; now += 10) fast.sample({ now, moving: true, frameMs: 5, frameBudgetMs: 1000 / 240 });
  assert.equal(fast.getStats().scale, 0.96);
});

test('a cadence change or interrupted measurement starts a fresh resolution-overload window', () => {
  const quality = new AdaptiveQuality();
  for (let now = 0; now <= 300; now += 50) quality.sample({ now, moving: true, frameMs: 25 });
  for (let now = 350; now <= 700; now += 50) assert.equal(quality.sample({ now, moving: true, frameMs: 25, frameBudgetMs: 1000 / 60 }), 1);
  assert.equal(quality.sample({ now: 750, moving: true, frameMs: 25, frameBudgetMs: 1000 / 60 }), 0.96);
  quality.sample({ now: 760, moving: true, frameMs: NaN });
  for (let now = 1000; now <= 1300; now += 50) assert.equal(quality.sample({ now, moving: true, frameMs: 25 }), 0.96);
});

test('GPU timing remains asynchronous with at most four outstanding queries and no blocking result reads', () => {
  const ext = { TIME_ELAPSED_EXT: 1, GPU_DISJOINT_EXT: 2 };
  let created = 0, available = false, disjoint = false, resultReads = 0;
  const deleted = [];
  const gl = {
    CURRENT_QUERY: 3, QUERY_RESULT_AVAILABLE: 4, QUERY_RESULT: 5,
    getExtension: () => ext, createQuery: () => ({ id: ++created }), deleteQuery: q => deleted.push(q.id),
    beginQuery() {}, endQuery() {}, getQuery: () => null,
    getParameter: () => disjoint,
    getQueryParameter(query, parameter) {
      if (parameter === this.QUERY_RESULT_AVAILABLE) return available;
      assert(available, 'must never synchronously wait for an unavailable result');
      resultReads++; return 7e6;
    },
  };
  const timer = new GpuFrameTimer(gl);
  for (let i = 0; i < 20; i++) { timer.begin(); timer.end(); assert.equal(timer.poll(), null); }
  assert.equal(created, 4);
  assert.equal(resultReads, 0);
  available = true;
  assert.equal(timer.poll(), 7);
  assert.equal(resultReads, 4);
  timer.begin(); timer.end(); assert.equal(created, 4, 'query objects are reused');
  disjoint = true; assert.equal(timer.poll(), null);
  assert.equal(deleted.length, 4);
  timer.dispose();
  assert.equal(timer.supported, false);
});
