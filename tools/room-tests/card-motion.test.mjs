// card-motion-20261203: the homepage card sets re-rendered at 60 frames a second (manifest entries with "fps")
// and the even-cadence stepping in exploded.js. The stepping is pinned here by running exploded.js's own code
// (evenSteps, vsyncPeriod and the two branches of animate()) on simulated displays with an exact clock; the
// Chrome check is in tools/hero-tests/card-preview.test.cjs. The manifest checks read the files themselves.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const root = new URL('../../', import.meta.url);
const read = (f) => readFileSync(new URL(f, root), 'utf8').replace(/\r\n/g, '\n');
const bytes = (f) => readFileSync(new URL(f, root));
const json = (f) => JSON.parse(read(f));
const source = read('exploded.js');
const between = (a, b) => {
  const i = source.indexOf(a), j = source.indexOf(b, i);
  assert.ok(i >= 0 && j > i, `${a} ... ${b}`);
  return source.slice(i, j);
};

// The code under test, as written in exploded.js.
const constants = between('  const EVEN_TOLERANCE', '  const MODES = {');
const fpsBranch = between('    if (state.config.fps) {', '    } else {\n      next = Math.min(1, state.progress + (elapsed / 1000) * PLAY_FPS / last);');
const legacyBranch = between('    } else {\n      next = Math.min(1, state.progress + (elapsed / 1000) * PLAY_FPS / last);', '    for (let i = current + 1; i <= index; i++) {');
const stepper = vm.runInNewContext(`(() => {
  const PLAY_FPS = 40;
${constants}
  return (state, last, now, lastTime) => {
    const interval = lastTime ? now - lastTime : 0;
    const elapsed = lastTime ? Math.min(64, interval) : 16;
    const current = Math.round(state.progress * last);
    let next, index, carry = 0;
${fpsBranch}${legacyBranch}
    state.vsyncCarry = carry;
    state.progress = next;
    return index;
  };
})()`);

// One pass on a display at `hz` from pose 0: rAF timestamps on an exact grid (late: { vsync: extra vsyncs }),
// returns the pose shown on every vsync from the first step to the last pose. Every pose is decoded.
function pass(hz, { frames = 150, fps = 60, late = {}, carry = 0 } = {}) {
  const state = { config: { fps }, progress: 0, vsyncCarry: carry };
  const last = frames - 1, period = 1000 / hz, shown = [];
  let lastTime = 0, t = 1000, v = 0;
  while (state.progress < 1 && shown.length < 2000) {
    t += period * (1 + (late[v] || 0)); v += 1;
    shown.push(stepper(state, last, t, lastTime));
    lastTime = t;
  }
  return shown;
}
// Vsyncs each pose stays up (from the first pose that moved off 0), ignoring the first `warm` vsyncs.
const holds = (shown, warm = 0) => {
  const out = []; let run = 0;
  for (let i = warm + 1; i < shown.length; i++) { run += 1; if (shown[i] !== shown[i - 1]) { out.push(run); run = 0; } }
  return out;
};

test('fps entries step one pose per vsync at 60 Hz, two at 120 and 144 Hz, two poses per vsync at 30 Hz', () => {
  // The display period is assumed 60 Hz until three intervals are known; a fresh page warms it once.
  const warmed = () => { pass(60); };
  warmed();
  const s60 = pass(60);
  assert.deepEqual(s60, Array.from({ length: 149 }, (_, i) => i + 1), '60 Hz: 1, 2, ..., 149 on consecutive vsyncs');
  for (const [hz, vsyncsPerPose] of [[120, 2], [144, 2]]) {
    pass(hz); pass(hz);   // the period estimate settles on this display
    const s = pass(hz);
    const h = holds(s, 1);
    assert.ok(h.every((x) => x === vsyncsPerPose), `${hz} Hz: every pose held ${vsyncsPerPose} vsyncs (${[...new Set(h)]})`);
    assert.equal(s.at(-1), 149);
  }
  pass(30); pass(30);
  const s30 = pass(30);
  const steps = s30.slice(1).map((x, i) => x - s30[i]);
  assert.ok(steps.slice(0, -1).every((x) => x === 2), '30 Hz: two poses a vsync');
  assert.equal(s30.at(-1), 149);
  // 75 Hz: one pose a vsync (the pass is 20 % shorter); 90 Hz is uneven either way and follows time.
  pass(75); pass(75);
  assert.deepEqual(pass(75), Array.from({ length: 149 }, (_, i) => i + 1));
  pass(90); pass(90);
  const s90 = pass(90);
  assert.ok(Math.abs(s90.length / 90 - 149 / 60) <= 1.5 / 90, `90 Hz: the pass keeps time (${s90.length} vsyncs)`);
  assert.equal(s90.at(-1), 149);
});

test('a late vsync counts as the vsyncs it spanned; a reset or a seek clears the carry', () => {
  pass(120); pass(120);
  const late = pass(120, { late: { 40: 1 } });   // one rAF 16.7 ms instead of 8.3 ms
  const normal = pass(120);
  assert.equal(late.length, normal.length - 1, 'the pass keeps time');
  assert.equal(late.at(-1), 149);
  // The carry is per card and goes back to 0 whenever the card is reset or seeked.
  const reset = between('  function resetState(state, immediate = false) {', '  function resetAll() {');
  const seek = between('  function setProgress(state, progress) {', '  function resetState(');
  assert.match(reset, /state\.vsyncCarry = 0;/);
  assert.match(seek, /state\.vsyncCarry = 0;/);
  assert.match(source, /waitingIndex: null, vsyncCarry: 0 \};/);
  // A stale carry would start the next pass a vsync early.
  pass(120); pass(120);
  assert.notDeepEqual(pass(120, { carry: 1 }), pass(120, { carry: 0 }));
});

test('entries without fps keep the published 40 fps pass, unchanged', () => {
  // The legacy branch is the c500e6c7 / e0997237 code, word for word.
  assert.match(legacyBranch, /^    \} else \{\n      next = Math\.min\(1, state\.progress \+ \(elapsed \/ 1000\) \* PLAY_FPS \/ last\);\n      index = Math\.round\(next \* last\);\n    \}\n$/);
  assert.match(source, /const interval = lastTime \? now - lastTime : 0;\n    const elapsed = lastTime \? Math\.min\(64, interval\) : 16;/);
  // 121 frames at 40 a second on a 60 Hz display: poses held 1 and 2 vsyncs alternately, about 3.0 s.
  const s = pass(60, { frames: 121, fps: 0 });
  assert.ok(Math.abs(s.length / 60 - 3.0) < 0.05, `${s.length} vsyncs`);
  const h = holds(s, 1);
  assert.ok(h.every((x) => x === 1 || x === 2), `${[...new Set(h)]}`);
  // normalizeConfig passes fps through only in range.
  const norm = between('  function normalizeConfig(config) {', '  function setupCard(card, config) {');
  assert.match(norm, /fps: Number\.isFinite\(config\.fps\) && config\.fps >= 10 && config\.fps <= 240 \? config\.fps : 0,/);
});

// ---- the new homepage manifest
const manifest = json('assets/exploded/manifest-white-20261203.json');
const published = json('assets/exploded/manifest-white-20261024.json');
const FPS_KEYS = ['vineRobot', 'javelin', 'brakeSim', 'aura', 'scanner', 'seat', 'materialTest', 'ansysCfd', 'pool', 'lineFollower',
  'formlabs', 'education', 'ftc', 'carbonSeat'];
const LEGACY_KEYS = ['steering', 'telecaster'];
const sha = (b) => createHash('sha256').update(b).digest('hex');

test('The homepage reads the new manifest; the detail pages keep theirs; the new frames are immutable', () => {
  const index = read('index.html');
  // Both pages read the newest copies: steering's set with the bearings and cross screws (steering-assembly-20261223) and
  // the seventeenth project's frames (jacket-20261224); both are checked below.
  assert.ok(index.includes('<script src="exploded.js?v=motion-20261203" data-manifest="assets/exploded/manifest-white-20261226.json"></script>'));
  assert.ok(read('case-study.html').includes('<script defer src="exploded.js?v=motion-20261203" data-manifest="assets/exploded/manifest-detail-white-20261224.json"></script>'));
  const rules = json('vercel.json').headers;
  const rule = rules.find((r) => r.source === '/assets/exploded/card-motion-20261203/:path*');
  assert.ok(rule && rule.headers.some((h) => h.key === 'Cache-Control' && h.value === 'public, max-age=31536000, immutable'));
  assert.deepEqual(Object.keys(manifest.projects), Object.keys(published.projects), 'same 16 projects in the same order');
  assert.equal(manifest.revision, 'card-motion-20261203');
});

test('Steering and telecaster keep their published 40 fps entries; 14 cards play 150 frames at 60 fps', () => {
  for (const key of LEGACY_KEYS) assert.deepEqual(manifest.projects[key], published.projects[key], key);
  const modes = new Set([...between('  const MODES = {', '  const clamp =').matchAll(/^    (\w+): \{/gm)].map((m) => m[1]));
  for (const key of FPS_KEYS) {
    const e = manifest.projects[key];
    assert.equal(e.fps, 60, key);
    assert.equal(e.frames.length, 150, key);
    assert.ok(e.width * e.height * 4 * e.frames.length <= 160 * 1024 * 1024, `${key}: decoded set within 160 MiB`);
    assert.ok(modes.has(e.mode), `${key}: mode ${e.mode}`);
    assert.equal(e.poster, e.frames[0]);
    let total = 0;
    e.frames.forEach((url, i) => {
      const [path, v] = url.split('?v=');
      assert.equal(path, `assets/exploded/card-motion-20261203/sd/${key}/${String(i).padStart(3, '0')}.webp`);
      const b = bytes(path); total += b.length;
      assert.equal(v, sha(b).slice(0, 12), `${key} ${i}: cache key`);
    });
    assert.equal(e.bytes, total); assert.equal(e.chunkBytes, total);
    const seen = new Set();
    for (const chunk of e.chunks) {
      const [path, v] = chunk.url.split('?v=');
      const b = bytes(path);
      assert.equal(v, sha(b).slice(0, 12)); assert.equal(b.length, chunk.bytes);
      for (const f of chunk.frames) {
        assert.ok(!seen.has(f.index)); seen.add(f.index);
        assert.ok(b.subarray(f.offset, f.offset + f.length).equals(bytes(e.frames[f.index].split('?')[0])), `${key} chunk frame ${f.index}`);
      }
    }
    assert.equal(seen.size, 150);
    const prov = json(e.provenance);
    assert.equal(prov.project, key); assert.equal(prov.fps, 60); assert.equal(prov.frameCount, 150);
    assert.ok(existsSync(new URL(prov.plan, root)) && sha(bytes(prov.plan)) === prov.planSha256, `${key}: plan`);
    assert.ok(sha(bytes(prov.sourceManifest)) === prov.sourceManifestSha256, `${key}: source manifest`);
    // Every other field of the entry is the published one (label and mode change only where the motion did).
    const rest = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !['fps', 'poster', 'frames', 'provenance', 'bytes', 'chunks', 'chunkBytes', 'mode', 'label'].includes(k)));
    assert.deepEqual(rest(e), rest(published.projects[key]), key);
  }
  assert.deepEqual(Object.fromEntries(['javelin', 'lineFollower'].map((k) => [k, manifest.projects[k].mode])), { javelin: 'propellers', lineFollower: 'wheel_drive' });
  const ct = manifest.chunkTransport;
  assert.equal(ct.frameCount, Object.values(manifest.projects).reduce((a, p) => a + p.frames.length, 0));
  assert.equal(ct.bytes, Object.values(manifest.projects).reduce((a, p) => a + p.chunkBytes, 0));
});

test('Frame 0 is the published cover frame; periodic passes end on it', () => {
  const first = (k) => bytes(manifest.projects[k].frames[0].split('?')[0]);
  const old = (k) => bytes(published.projects[k].frames[0].split('?')[0]);
  // Byte for byte where the current pipeline reproduces the published frame 0 (tools/card-motion-20261203/README.md
  // lists the others: ftc is pixel-identical, vineRobot, education and carbonSeat differ by a few levels).
  for (const k of ['javelin', 'brakeSim', 'aura', 'scanner', 'seat', 'materialTest', 'ansysCfd', 'pool', 'lineFollower', 'formlabs']) {
    assert.ok(first(k).equals(old(k)), `${k}: frame 0`);
  }
  for (const k of ['scanner', 'formlabs', 'javelin', 'lineFollower', 'pool']) {
    assert.ok(bytes(manifest.projects[k].frames[149].split('?')[0]).equals(first(k)), `${k}: the last pose is the cover`);
  }
});

// steel-20261216: the steering parts re-rendered in matte steel. The pages read copies of the two published manifests
// in which only the steering entry moves to the new dated set: same frame count, size, mode, label and chunk layout,
// every frame and chunk content-addressed, the poster is frame 0, and every other project is the published entry.
// steering-assembly-20261223: the same step once more, to the frames with the bearings and the lower shaft's cross screws.
for (const [title, set, home, detail, homeBase, detailBase] of [
  ['The steel-20261216 manifests change only steering, to the matte-steel frames', 'steering-steel-20261216',
    'manifest-white-20261216', 'manifest-detail-white-20261216', 'manifest-white-20261203', 'manifest-detail-white-20261024'],
  ['The 20261223 manifests change only steering, to the frames with the bearings and cross screws', 'steering-assembly-20261223',
    'manifest-white-20261223', 'manifest-detail-white-20261223', 'manifest-white-20261216', 'manifest-detail-white-20261216'],
]) test(title, () => {
  for (const [name, base, quality] of [[`assets/exploded/${home}.json`, json(`assets/exploded/${homeBase}.json`), 'sd'],
    [`assets/exploded/${detail}.json`, json(`assets/exploded/${detailBase}.json`), 'hd']]) {
    const next = json(name);
    assert.deepEqual(Object.keys(next.projects), Object.keys(base.projects), name);
    for (const key of Object.keys(base.projects)) if (key !== 'steering') assert.deepEqual(next.projects[key], base.projects[key], `${name} ${key}`);
    const e = next.projects.steering, b = base.projects.steering;
    const fixed = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !['poster', 'frames', 'provenance', 'bytes', 'chunks', 'chunkBytes'].includes(k)));
    assert.deepEqual(fixed(e), fixed(b), name);
    assert.equal(e.frames.length, b.frames.length); assert.equal(e.chunks.length, b.chunks.length); assert.equal(e.poster, e.frames[0]);
    let total = 0;
    e.frames.forEach((url, i) => {
      const [path, v] = url.split('?v=');
      assert.equal(path, `assets/exploded/${set}/${quality}/steering/${String(i).padStart(2, '0')}.webp`);
      const f = bytes(path); total += f.length; assert.equal(v, sha(f).slice(0, 12));
    });
    assert.equal(e.bytes, total); assert.equal(e.chunkBytes, total);
    e.chunks.forEach((chunk, n) => {
      const [path, v] = chunk.url.split('?v=');
      const c = bytes(path); assert.equal(v, sha(c).slice(0, 12)); assert.equal(c.length, chunk.bytes);
      assert.deepEqual(chunk.frames.map((f) => f.index), b.chunks[n].frames.map((f) => f.index), `${name} chunk ${n} frames`);
      for (const f of chunk.frames) assert.ok(c.subarray(f.offset, f.offset + f.length).equals(bytes(e.frames[f.index].split('?')[0])));
    });
    const prov = json(e.provenance);
    assert.equal(prov.revision, set); assert.equal(prov.supersedes, b.provenance); assert.equal(prov.frameCount, 121);
    assert.equal(sha(bytes(`assets/studio-motion/${prov.sourceManifest}`)), prov.sourceManifestSha256);
    const ct = next.chunkTransport;
    assert.equal(ct.frameCount, Object.values(next.projects).reduce((a, p) => a + p.frames.length, 0));
    assert.equal(ct.chunkCount, Object.values(next.projects).reduce((a, p) => a + p.chunks.length, 0));
    assert.equal(ct.bytes, Object.values(next.projects).reduce((a, p) => a + p.chunkBytes, 0));
  }
  const rules = json('vercel.json').headers;
  for (const dir of ['exploded', 'editorial', 'studio-motion']) {
    const rule = rules.find((r) => r.source === `/assets/${dir}/${set}/:path*`);
    assert.ok(rule && rule.headers.some((h) => h.key === 'Cache-Control' && h.value === 'public, max-age=31536000, immutable'), dir);
  }
});

// jacket-20261224: the seventeenth project. The pages read copies of the two 20261223 manifests with one entry more, after the
// brake; on the homepage AURA's and the seat's cards have their tours' models as well (home-models-20261224, checked by home-models.test.mjs). Every other entry is the published one.
test('The 20261224 manifests add the jA/Cket module and, on the homepage, the new cards of AURA and the seat: 150 card frames at 60 a second, 121 on the project page', () => {
  const live = json('assets/studio-motion/index.json').projects.jacket;
  for (const [name, base, quality, count, size, fps] of [['manifest-white-20261224', 'manifest-white-20261223', 'sd', 150, [640, 427], 60],
    ['manifest-detail-white-20261224', 'manifest-detail-white-20261223', 'hd', 121, [1280, 854], undefined]]) {
    const next = json(`assets/exploded/${name}.json`), before = json(`assets/exploded/${base}.json`), { jacket: e, ...others } = next.projects;
    if (quality === 'sd') for (const key of ['aura', 'seat']) { assert.ok(others[key].poster.startsWith(`assets/exploded/home-models-20261224/sd/${key}/`)); delete others[key]; delete before.projects[key]; }
    assert.deepEqual(others, before.projects, name);
    const keys = Object.keys(next.projects); assert.equal(keys.length, 17); assert.equal(keys[keys.indexOf('brakeSim') + 1], 'jacket', name);
    assert.deepEqual([e.frames.length, e.width, e.height, e.fps, e.streaming], [count, ...size, fps, quality === 'hd' ? true : undefined], name);
    if (quality === 'sd') assert.ok(e.width * e.height * 4 * count <= 160 * 1024 * 1024, 'decoded set within 160 MiB');
    const modes = new Set([...between('  const MODES = {', '  const clamp =').matchAll(/^    (\w+): \{/gm)].map((m) => m[1])); assert.ok(modes.has(e.mode), e.mode);
    assert.equal(e.poster, e.frames[0]); let total = 0;
    e.frames.forEach((url, i) => { const [path, v] = url.split('?v='); assert.equal(path, `assets/exploded/jacket-20261224/${quality}/jacket/${String(i).padStart(3, '0')}.webp`); const b = bytes(path); total += b.length; assert.equal(v, sha(b).slice(0, 12), `${name} ${i}`); });
    assert.equal(e.bytes, total); assert.equal(e.chunkBytes, total);
    const seen = new Set();
    for (const chunk of e.chunks) { const [path, v] = chunk.url.split('?v='), c = bytes(path); assert.equal(v, sha(c).slice(0, 12)); assert.equal(c.length, chunk.bytes);
      for (const f of chunk.frames) { assert.ok(!seen.has(f.index)); seen.add(f.index); assert.ok(c.subarray(f.offset, f.offset + f.length).equals(bytes(e.frames[f.index].split('?')[0]))); } }
    assert.equal(seen.size, count);
    const ct = next.chunkTransport, all = Object.values(next.projects), sum = (of) => all.reduce((a, p) => a + of(p), 0);
    assert.deepEqual([ct.frameCount, ct.chunkCount, ct.bytes], [sum((p) => p.frames.length), sum((p) => p.chunks.length), sum((p) => p.chunkBytes)]);
    // made from the model the page shows
    const prov = json(e.provenance); assert.deepEqual([prov.model.manifest, prov.model.sha256], [`assets/studio-motion/${live.manifest}`, live.sha256]); assert.equal(sha(bytes(prov.model.manifest)), live.sha256);
  }
  const rules = json('vercel.json').headers;
  for (const dir of ['exploded/jacket-20261224', 'editorial/jacket-20261224', 'jacket-20261224', 'editorial/lines-20261224', 'detail-drawing-20261224', 'editorial/jacket-20261223', 'jacket-20261223', 'studio-motion/jacket-20261223']) {
    const rule = rules.find((r) => r.source === `/assets/${dir}/:path*`);
    assert.ok(rule && rule.headers.some((h) => h.key === 'Cache-Control' && h.value === 'public, max-age=31536000, immutable'), dir);
  }
});
