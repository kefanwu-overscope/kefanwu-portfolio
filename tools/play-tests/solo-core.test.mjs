// The rules of the solo game: which notes become tiles and in which lane, how a press is judged, what the band is told, the crowd, the player's own delay, a pause, the
// endless game, and that no habit gets round playing.   node --test tools/play-tests/solo-core.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../../play/20270204/solo-core.js';
import { createRunner } from '../../play/20270204/runner.js';
import { STANDINS } from './solo-standins.mjs';
import { HABITS, PEOPLE, WALKERS, mean, person, play, realSongs, seeds } from './solo-people.mjs';

const { STEP, LEVELS } = core, LEVEL = ['easy', 'normal', 'hard'], EPS = 3e-3, near = (a, b, by = 1e-6) => Math.abs(a - b) <= by;
const REAL = await realSongs(), SONGS = [core.SCALE, ...STANDINS, ...REAL], byKey = (key) => STANDINS.find((song) => song.key === key);
// a song of single notes at given times, all in one place unless told otherwise
const tune = (times, more = {}) => ({ key: 'tune', name: 'Tune', seconds: times.at(-1) + 2, lead: 2, bars: times.map((unused, i) => 2 * i).filter((b) => b <= times.at(-1) + 2), notes: times.map((at, i) => ({ i, at, long: 0.3, string: 3, fret: 5 + 2 * (i % 4), beat: i, tile: 1, ...more[i] })) });
const run = (song, options = {}) => { const state = core.create({ options: { song, ...options } }), told = []; const to = (at, events = []) => { while (state.at < at - 1e-9 && !core.result(state)) { core.step(state, {}); told.push(...core.take(state)); } for (const one of events) told.push(...core.act(state, one)); }; return { state, told, to, tap(at, lane, seconds = 0.08) { to(at, [{ t: 'down', lane, at }]); to(at + seconds, [{ t: 'up', lane, at: at + seconds }]); }, words: () => told.map((one) => one.t) }; };
const finish = (state, think) => { let guard = 200 / STEP; while (!core.result(state) && guard--) core.step(state, think(state)); return core.result(state); };

/* ---------- from a solo to tiles ---------- */
test('every level can be played: no two tiles too near, no finger twice too soon, never more than two keys', () => {
  for (const song of SONGS) for (const level of LEVEL) {
    const tiles = core.chart(song, level), rule = LEVELS[level], name = `${song.key} ${level}`; assert.ok(tiles.length >= 10, name);
    tiles.forEach((t, k) => {
      assert.ok(t.lane >= 0 && t.lane < 4 && t.twin < 4 && t.twin !== t.lane, name); assert.equal(t.at, song.notes[t.i].at); assert.equal(t.k, k);
      const next = tiles[k + 1]; if (next) { assert.ok(next.at - t.at >= rule.gap - EPS, `${name}: ${(next.at - t.at).toFixed(3)} s at ${t.at}`); if (t.end) assert.ok(t.end <= next.at - 0.1 + EPS, `${name}: a held tile ends before the next`); }
      for (let j = k + 1; j < tiles.length && tiles[j].at - t.at < rule.finger - EPS; j++) assert.notEqual(tiles[j].lane, t.lane, `${name}: one finger twice within ${(tiles[j].at - t.at).toFixed(2)} s at ${t.at}`);
      if (t.end) assert.ok(song.notes[t.i].long >= core.HOLD, `${name}: only long notes are held`);
    });
    for (const t of tiles) assert.ok(tiles.filter((o) => o.at >= t.at && o.at < t.at + 3 - EPS).length - 1 <= Math.ceil(rule.most * 3), `${name}: too many from ${t.at}`);
  }
});
test('Easy asks for the tune, three lanes at once, no two keys; Normal more; Hard nearly every note a hand can play', () => {
  for (const song of [...STANDINS, ...REAL]) {
    const [easy, normal, hard] = LEVEL.map((level) => core.chart(song, level)), rate = (tiles) => tiles.length / song.bars.at(-1); assert.ok(easy.length <= normal.length && normal.length <= hard.length, song.key);
    assert.ok(easy.every((t) => t.twin < 0)); assert.ok(rate(easy) <= LEVELS.easy.most && rate(hard) <= LEVELS.hard.most, song.key); const notes = song.notes.length / song.bars.at(-1); if (notes > 2.5) assert.ok(rate(easy) >= 1.2, `${song.key}: Easy ${rate(easy).toFixed(2)} a second`);
    assert.ok(hard.length / song.notes.length >= (notes > 8 ? 0.68 : 0.75), `${song.key}: Hard has ${(hard.length / song.notes.length).toFixed(2)} of the notes`);
    let phrase = []; const lanes = []; for (const t of easy) { if (t.first) { lanes.push(new Set(phrase)); phrase = []; } phrase.push(t.lane); } lanes.push(new Set(phrase)); assert.ok(lanes.every((set) => set.size <= 3), `${song.key}: three lanes in a phrase on Easy`);
  }
});
test('the lanes go up and down with the tune', () => {
  for (const song of [...STANDINS, ...REAL]) for (const level of LEVEL) {
    const tiles = core.chart(song, level); let with_ = 0, all = 0; const used = new Set(tiles.map((t) => t.lane));
    tiles.forEach((t, k) => { const p = tiles[k - 1]; if (!p || t.first) return; const up = Math.sign(song.notes[t.i].fret + [40, 45, 50, 55, 59, 64][song.notes[t.i].string] - song.notes[p.i].fret - [40, 45, 50, 55, 59, 64][song.notes[p.i].string]); if (!up) return; all++; if (Math.sign(t.lane - p.lane) === up) with_++; });
    assert.ok(with_ / all >= (REAL.includes(song) ? 0.65 : 0.75), `${song.key} ${level}: ${(with_ / all).toFixed(2)}`); assert.equal(used.size, 4, `${song.key} ${level} uses all four lanes`);
  }
});
test('two keys at once stand on accents and struck chords only, with room round them', () => {
  for (const song of [...STANDINS, ...REAL]) for (const level of ['normal', 'hard']) { const tiles = core.chart(song, level), pairs = tiles.filter((t) => t.twin >= 0); assert.ok(pairs.length, `${song.key} ${level}`);
    for (const t of pairs) { const n = song.notes[t.i]; assert.ok(n.accent || n.also?.length, `${song.key}: ${t.at}`); assert.ok(tiles.every((o) => o === t || Math.abs(o.at - t.at) >= LEVELS[level].air - EPS), `${song.key} ${level}: ${t.at}`); } }
  const tiles = core.chart(byKey('arches'), 'hard'), at = tiles.findIndex((t) => t.twin >= 0); assert.ok(tiles[at + 1].twin >= 0, 'the two struck chords follow each other as two double tiles');
});
test('a song without marks is read by its beats, and rounding its times does not turn a steady passage over', () => {
  const plain = (song) => ({ ...song, notes: song.notes.map(({ tile, ...n }) => n) }), rough = (song) => ({ ...song, notes: song.notes.map((n) => ({ ...n, at: Math.round(n.at * 1000) / 1000 })) });
  for (const song of STANDINS) for (const level of LEVEL) { const a = core.chart(song, level), b = core.chart(plain(song), level), c = core.chart(rough(song), level); assert.ok(b.length > 0.7 * a.length && b.length < 1.4 * a.length, `${song.key} ${level}: ${a.length}, ${b.length}`); if (song.key === 'creep') assert.ok(Math.abs(c.length - a.length) <= 1, level); else assert.deepEqual(c.map((t) => [t.i, t.lane, t.twin]), a.map((t) => [t.i, t.lane, t.twin]), `${song.key} ${level}`); } // (one that gets faster passes the limits somewhere)
});

/* ---------- one press ---------- */
test('Perfect, Good and Miss, and what the band hears of it', () => {
  const song = tune([1, 2, 3, 4, 5]), r = run(song), { tiles } = r.state; r.state.delay.known = true;
  r.tap(1.03, tiles[0].lane); assert.equal(r.state.last.word, 'Perfect'); r.tap(2.1, tiles[1].lane); assert.equal(r.state.last.word, 'Good'); r.to(3.2); assert.equal(r.state.last.word, 'Miss'); assert.equal(r.state.open, false); r.tap(3.9, tiles[3].lane); assert.equal(r.state.last.word, 'Good'); assert.equal(r.state.open, true);
  assert.deepEqual(r.words(), ['hit', 'hit', 'miss', 'open', 'hit']); assert.ok(near(r.told[1].late, 0.1, 1e-4) && r.told[4].late < 0); assert.deepEqual(r.state.count, { perfect: 1, good: 2, half: 0, miss: 1, stray: 0, let: 0 });
});
test('a single miss is a stumble that mends by itself on Easy and Normal; on Hard, and after two in a row, the solo waits for a hit', () => {
  for (const [level, mends] of [['easy', true], ['normal', true], ['hard', false]]) { const r = run(tune([1, 3, 5, 6, 9]), { level }); r.to(2.5); assert.equal(r.state.open, mends, level); assert.deepEqual(r.words(), mends ? ['miss', 'open'] : ['miss']); r.to(4.5); assert.equal(r.state.open, false, `${level}: two in a row`); }
});
test('a missed tile does not damp the one played after it', () => {
  const song = tune([1, 1.1, 1.2, 2], { 3: { accent: true } }), r = run(song, { level: 'hard' }), { tiles } = r.state; r.state.delay.known = true; r.tap(1.1, tiles[1].lane, 0.05); r.tap(1.2, tiles[2].lane, 0.05); r.to(1.5);
  assert.deepEqual(r.words(), ['hit', 'hit']); assert.equal(r.state.open, true); assert.equal(r.state.count.miss, 1); assert.equal(r.state.chain, 1, 'the chain is gone all the same: only the last hit counts');
});
test('a late finger strikes a note again only if it was silent', () => {
  const r = run(tune([1, 2, 3])), { tiles } = r.state; r.to(2.34); assert.equal(r.state.open, false); r.tap(3.08, tiles[2].lane); assert.ok(r.state.strings[3].ring > 0.4, 'the string swings again'); assert.equal(r.words().at(-1), 'hit');
});
test('a key pressed in time counts though the page tells it a little late', () => {
  const late = (told) => { const s = core.create({ options: { song: tune([1, 2, 3]), level: 'easy' } }), t = s.tiles[1]; s.delay.known = true; const good = core.LEVELS.easy.good; for (let k = 0; s.at < t.at + good - 0.01 + told && k < 2000; k++) core.step(s, {}); core.act(s, { t: 'down', lane: t.lane, at: t.at + good - 0.01 }); return t.grade; };
  assert.equal(late(0), 1); assert.equal(late(0.04), 1, '40 ms later'); assert.equal(late(0.12), 0, 'but not for ever');
});
test('the hand reaches every note of every song, and does not run to and fro', async () => {
  for (const song of await realSongs()) { const hands = core.handsOf(song.notes); let moves = 0; song.notes.forEach((n, i) => { for (const f of [n.fret, ...(n.also || []).map((one) => one[1])]) assert.ok(!f || (f >= hands[i] - 1 && f <= hands[i] + 4), `${song.key} note ${i}: fret ${f}, hand at ${hands[i]}`); if (i && hands[i] !== hands[i - 1]) moves++; }); assert.ok(moves < song.seconds, `${song.key}: ${moves} moves`); }
});
test('a key without a tile costs the chain and a little, but not before the first tile is in sight', () => {
  const r = run(tune([3, 4, 5, 6])), { tiles } = r.state; r.tap(0.5, 0); assert.equal(r.state.count.stray, 0); r.tap(3, tiles[0].lane); r.tap(4, tiles[1].lane); const before = r.state.score; r.tap(4.5, 1); assert.equal(r.state.count.stray, 1); assert.equal(r.state.chain, 0); assert.ok(r.state.score < before); assert.equal(r.words().at(-1), 'stray'); assert.equal(r.state.open, true, 'the solo goes on');
});
test('six in a row for each step of the multiplier, up to four, and one miss takes it back', () => {
  const r = run(tune(Array.from({ length: 24 }, (unused, i) => 1 + i * 0.5))), { tiles } = r.state, seen = []; tiles.slice(0, 20).forEach((t) => { r.tap(t.at, t.lane); seen.push(r.state.times); });
  assert.deepEqual([seen[4], seen[5], seen[10], seen[11], seen[16], seen[17], seen[19]], [1, 2, 2, 3, 3, 4, 4]); r.to(tiles[20].at + 0.3); assert.equal(r.state.times, 1); assert.ok(r.state.events.some((e) => e.type === 'drop' && e.from === 4));
});
test('a long tile: held to the end, let go too soon, and a finger that slips', () => {
  const song = tune([1, 4, 7], { 0: { long: 2 }, 1: { long: 2 }, 2: { long: 1 } }), points = (seconds) => { const r = run(song), { tiles } = r.state; assert.ok(tiles[0].end > 2.8); r.tap(1, tiles[0].lane, seconds); r.to(3.5); return r; };
  const whole = points(2), nearly = points(1.9), half = points(1); assert.equal(whole.state.count.let, 0); assert.equal(whole.state.score, nearly.state.score, 'near the end counts as the end'); assert.ok(half.state.score < whole.state.score && half.state.count.let === 1); assert.deepEqual(half.words(), ['hit', 'let']); assert.equal(half.state.chain, 1, 'letting go does not break the chain'); assert.equal(half.state.open, true);
  const r = run(song), { tiles } = r.state; r.tap(1, tiles[0].lane, 0.8); r.to(1.88, [{ t: 'down', lane: tiles[0].lane, at: 1.88 }]); r.to(3.3); assert.equal(r.state.score, whole.state.score, 'a short slip is forgiven');
});
test('a double tile: both keys, or half the points', () => {
  const song = tune([1, 3, 5, 7], { 1: { accent: true } }), r = run(song, { level: 'normal' }), t = r.state.tiles[1]; assert.ok(t.twin >= 0); r.state.delay.known = true; r.tap(1, r.state.tiles[0].lane);
  r.to(3, [{ t: 'down', lane: t.lane, at: 3 }]); assert.equal(r.words().at(-1), 'hit', 'the first key already sounds the note'); assert.equal(r.state.count.perfect, 1); r.to(3.03, [{ t: 'down', lane: t.twin, at: 3.03 }]); assert.equal(r.state.count.perfect, 2);
  const one = run(song, { level: 'normal' }); one.state.delay.known = true; one.tap(1, one.state.tiles[0].lane); one.tap(3, t.twin); one.to(3.5); assert.equal(one.state.count.half, 1); assert.equal(one.state.last.word, 'Half'); assert.ok(one.state.score > 0 && one.state.score < r.state.score); assert.ok(!one.words().includes('miss'));
});
test('a finger on glass gets more time', () => { const grade = (touch) => { const r = run(tune([1, 2, 3]), { touch }); r.state.delay.known = true; r.tap(1.17, r.state.tiles[0].lane); return r.state.count.good; }; assert.equal(grade(false), 0); assert.equal(grade(true), 1); });

/* ---------- the player's own delay ---------- */
test('a delay up to 120 ms is found from the first eight hits and corrected; a scattered hand without one is left nearly alone', () => {
  const song = byKey('creep'); for (const lag of [-0.06, 0.05, 0.1]) { const r = play(person({ lag, sd: 0.015, lapse: 0, wrong: 0, slip: 0, cap: 20 }), { song, level: 'normal' }); assert.ok(near(r.own, lag, 0.012), `${lag}: ${r.own}`); assert.ok(r.perfect / r.of > 0.85, `${lag}: ${r.perfect} of ${r.of}`); }
  assert.ok(Math.abs(play(person({ lag: 0.3, sd: 0.01 }), { song }).own) <= core.MOST_DELAY); const calm = mean(seeds(30).map((seed) => Math.abs(play(person({ lag: 0, sd: 0.06 }), { song, seed }).own))); assert.ok(calm < 0.02, `${calm}`);
});
test('the delay of an earlier run is there from the first tile, the setting adds to it, and both have an end', () => {
  const song = tune([1, 2, 3]), r = run(song, { own: 0.1, delay: 0.05 }); r.state.delay.known = true; r.tap(1.15, r.state.tiles[0].lane); assert.equal(r.state.last.word, 'Perfect'); assert.ok(near(r.state.last.off, 0, 1e-3));
  const far = core.create({ options: { song, own: 9, delay: -9 } }); assert.equal(far.delay.own, core.MOST_DELAY); assert.equal(far.delay.set, -core.MOST_SET); core.act(far, { t: 'delay', seconds: 0.03 }); assert.equal(far.delay.set, 0.03);
});
test('who hammers is not measured', () => { for (const [name, one] of Object.entries(HABITS)) if (/all four,|rolling|all four on/.test(name)) assert.equal(play(one, { song: byKey('creep') }).own, 0, name); });

/* ---------- the crowd and the end ---------- */
test('a run ends soon after its last note, whatever the song still rings, and not before it can be judged', async () => {
  for (const song of await realSongs()) for (const level of LEVEL) { const state = core.create({ options: { song, level } }), last = Math.max(song.notes.at(-1).at + song.notes.at(-1).long, state.tiles.at(-1).end || state.tiles.at(-1).at); assert.ok(state.seconds - last > 0.5 && state.seconds - last < 1 && state.seconds <= song.seconds, `${song.key} ${level}: ${state.seconds - last}`); assert.ok(core.RING > core.MOST_DELAY + core.POST + core.LEVELS[level].good); }
});

test('Easy never stops; on Normal and Hard the crowd leaves after some seconds without a note, however dense the music is', () => {
  for (const song of STANDINS) for (const level of LEVEL) { const r = play(HABITS.nothing, { song, level }); assert.equal(r.ok, false); assert.equal(r.score, 0); if (level === 'easy') assert.equal(r.why, 'end'); else { assert.equal(r.why, 'crowd'); assert.ok(r.seconds > 4 && r.seconds < 16, `${song.key} ${level}: ${r.seconds}`); } }
  const r = run(byKey('creep'), { level: 'hard' }); r.to(40); assert.equal(r.words().at(-1), 'end', 'the band is told'); assert.ok(r.state.events.some((e) => e.type === 'low') || r.state.crowd === 0);
});
test('no habit gets round playing', () => {
  for (const song of STANDINS) for (const level of LEVEL) for (const [name, one] of Object.entries(HABITS)) { const r = play(one, { song, level }), words = core.verdict(r).word; assert.equal(r.ok, false, `${song.key} ${level}: ${name}`); assert.ok(r.score < 0.1 * LEVELS[level].points, `${song.key} ${level}: ${name} has ${r.score}`); assert.ok(['The band carried it', 'Lost the crowd'].includes(words), `${name}: ${words}`); if (level === 'easy' && /all four|rolling|three/.test(name)) assert.equal(r.score, 0, `${name}: hammering is nobody's best score`); }
});
test('people: a beginner gets through Easy with about three of four, a good player on Hard comes near the top, and steadier is always better', () => {
  const of = (name, song, level) => { const all = seeds(24).map((seed) => play(PEOPLE[name], { song, level, seed })); return { hits: mean(all.map((r) => (r.perfect + r.good) / r.of)), score: mean(all.map((r) => r.score)) / LEVELS[level].points, end: mean(all.map((r) => +(r.why === 'end'))), ok: mean(all.map((r) => +r.ok)) }; };
  const first = of('beginner', byKey('creep'), 'easy'); assert.ok(first.hits > 0.68 && first.hits < 0.83, `${first.hits}`); assert.equal(first.end, 1); assert.ok(first.ok > 0.95);
  for (const song of STANDINS) { const good = of('good', song, 'hard'); assert.ok(good.score > 0.65 && good.end === 1, `${song.key}: ${good.score}`); assert.equal(of('casual', song, 'normal').end, 1, song.key); for (const level of LEVEL) { const list = ['beginner', 'casual', 'good', 'expert'].map((name) => of(name, song, level).score); assert.deepEqual(list, [...list].sort((a, b) => a - b), `${song.key} ${level}`); } }
});
test('a run without a fault is worth the full points, and says so', () => { for (const song of SONGS) for (const level of LEVEL) { const r = finish(core.create({ options: { song, level } }), core.bot(1)); assert.equal(r.score, LEVELS[level].points, `${song.key} ${level}`); assert.ok(r.ok && Number.isInteger(r.score) && r.share === 1); assert.equal(core.verdict(r).word, 'Every note'); } });
test('the bot: the better the more points, the same seed the same run', () => { const score = (skill) => finish(core.create({ options: { song: byKey('arches'), level: 'normal' } }), core.bot(skill)).score, list = [0.3, 0.6, 0.85, 1].map(score); assert.deepEqual(list, [...list].sort((a, b) => a - b)); assert.ok(list[0] < list[3]); assert.equal(score(0.6), score(0.6)); });

/* ---------- the clock, a pause, the state ---------- */
test('the clock of the band leads: at any frame rate the same run, and it never goes back', () => {
  const song = byKey('creep'), scores = [30, 60, 144].map((rate) => { const state = core.create({ options: { song } }), bot = core.bot(1), rounds = Math.max(1, Math.round(120 / rate)); let now = -song.lead; while (!core.result(state)) { now += 1 / rate; for (let i = 0; i < rounds; i++) core.step(state, { ...bot(state), clock: now }); } return core.result(state).score; });
  assert.ok(scores.every((one) => one === LEVELS.easy.points), `${scores}`); const state = core.create({ options: { song } }); core.step(state, { clock: -song.lead }); core.step(state, { clock: 1 }); core.step(state, { clock: 0.9 }); assert.equal(state.at, 1);
});
test('a clock that still shows the last run\'s end does not end a new one', () => {
  const song = byKey('creep'), state = core.create({ options: { song } }); core.step(state, { clock: 48 }); assert.equal(core.result(state), null); assert.ok(near(state.at, -song.lead)); core.step(state, { clock: -song.lead + 0.02 }); assert.ok(near(state.at, -song.lead + 0.02)); core.step(state, { clock: 1.5 }); assert.equal(state.at, 1.5, 'later a long frame may jump');
  const late = core.create({ options: { song } }); for (let i = 0; i <= core.STALE; i++) core.step(late, { clock: 5 }); assert.equal(late.at, 5, 'if it stays there it is believed');
});
test('a pause, also in the middle of a held tile, costs nothing: from the bar\'s start the guitar plays alone and nothing is judged twice', () => {
  for (const song of STANDINS) for (const at of [0.7, 9.13, 20.4, 33.3]) for (const level of ['easy', 'hard']) {
    const state = core.create({ options: { song, level } }), bot = core.bot(1); while (state.at < at) core.step(state, bot(state)); const { score } = state, judged = state.tiles.filter((t) => t.state).length; core.act(state, { t: 'pause' }); const out = core.act(state, { t: 'resume' });
    assert.deepEqual(out.map((one) => one.t), ['open']); assert.ok(state.from <= at && (song.bars.includes(state.from) || state.from === -song.lead), `${state.from}`); assert.ok(at - state.from <= 5); assert.ok(state.score >= score);
    core.step(state, { clock: state.from }); assert.ok(near(state.at, state.from, 1e-6)); assert.equal(state.tiles.filter((t) => t.state).length, judged); while (!core.result(state)) core.step(state, bot(state)); assert.equal(core.result(state).score, LEVELS[level].points, `${song.key} ${level} at ${at}`); assert.equal(core.result(state).miss, 0);
  }
  const r = run(tune([1, 3, 5])); r.to(0.2); core.act(r.state, { t: 'pause' }); core.act(r.state, { t: 'resume' }); assert.equal(r.state.from, 0); const early = run(tune([1, 3, 5])); early.to(-1); core.act(early.state, { t: 'pause' }); core.act(early.state, { t: 'resume' }); assert.equal(early.state.from, -2, 'in the click-in: from its beginning');
});
test('keys pressed in a passage that is played again cost nothing', () => { const r = run(tune([1, 3.9, 5, 6])); r.to(3.5); core.act(r.state, { t: 'pause' }); core.act(r.state, { t: 'resume' }); const { raw } = r.state; r.tap(2.4, 0); r.tap(2.8, 3); assert.equal(r.state.count.stray, 0); assert.equal(r.state.raw, raw); });
test('the state is plain data: written down and read back in the middle, the run goes on the same', () => {
  for (const options of [{ song: byKey('arches'), level: 'hard' }, { mode: 'endless', songs: STANDINS }]) { let a = core.create({ seed: 5, options }); const think = (state) => ({ events: Math.floor(state.time / STEP) % 37 === 0 ? [{ t: 'down', lane: Math.floor(state.time * 7) % 4 }] : [] }); for (let i = 0; i < 1200; i++) core.step(a, think(a)); const b = JSON.parse(JSON.stringify(a)); assert.deepEqual(b, a); for (let i = 0; i < 1200; i++) { core.step(a, think(a)); core.step(b, think(b)); } assert.deepEqual(b, JSON.parse(JSON.stringify(a))); }
});
test('in the frame\'s runner every reaction is heard once', () => {
  const song = byKey('creep'), r = createRunner({ core, options: { song, level: 'normal' } }), bot = core.bot(1), seen = []; while (!r.result) { r.advance(1 / 60, bot); seen.push(...r.take()); }
  assert.equal(seen.filter((e) => e.type === 'perfect').length, r.result.of); assert.equal(seen.filter((e) => e.type === 'times').length, 3); assert.equal(seen.filter((e) => e.type === 'end').length, 1); assert.equal(new Set(seen.map((e) => e.n)).size, seen.length);
});

/* ---------- the picture and the neck ---------- */
test('a tile comes in, meets the line at its time and goes behind it', () => {
  const song = tune([5, 7]), state = core.create({ options: { song } }), { look } = LEVELS.easy, y = (now) => core.drawn(state, now).find((t) => t.k === 0)?.y; assert.equal(y(5 - look - 0.01), undefined); assert.ok(near(y(5 - look), 0, 1e-6)); assert.ok(near(y(5), 1)); assert.ok(y(5.2) > 1); assert.equal(y(6), undefined);
});
test('the neck shows the note that sounds: its string and fret, a chord\'s other fingers, its bend, and nothing after it', () => {
  const song = tune([1, 3, 5], { 0: { long: 1.5, bend: [[0.1, 0], [0.4, 2]] }, 1: { also: [[4, 6], [5, 5]] } }), r = run(song), { state } = r; r.tap(1, state.tiles[0].lane, 1.4); assert.ok(near(state.strings[3].bend, 2, 0.02)); assert.equal(core.heldFret(state, 3), 5); r.to(2.8); assert.equal(core.heldFret(state, 3), 0); r.tap(3, state.tiles[1].lane);
  assert.deepEqual([3, 4, 5, 2].map((s) => core.heldFret(state, s)), [7, 6, 5, 0]); assert.ok([3, 4, 5].every((s) => state.strings[s].ring > 0.3)); assert.equal(core.current(state).fret, 7);
});
test('a late key after a miss, on a note that is over already: the neck shows the note that the band strikes, the one that runs', () => {
  const song = tune([1, 2, 3, 3.1, 5], { 2: { long: 0.1, string: 3, fret: 7 }, 3: { long: 0.8, string: 2, fret: 9 } }), r = run(song, { level: 'easy' }), { state } = r, t = state.tiles.find((one) => one.at === 3); assert.ok(t && !state.tiles.some((one) => one.at === 3.1)); r.to(3.12); assert.ok(state.strings[2].ring < 0.2, 'shut: a dead stroke');
  r.tap(3.12, t.lane, 0.02); assert.ok(r.told.some((one) => one.t === 'hit')); assert.ok(state.strings[2].ring > 0.4 && core.heldFret(state, 2) === 9);
});
test('the keys: D F J K and the arrows, none in two lanes; the numbers belong to the pedals', () => { assert.deepEqual(['KeyD', 'KeyF', 'KeyJ', 'KeyK', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'ArrowRight', 'Digit1', 'Digit4', 'KeyP'].map(core.laneOf), [0, 1, 2, 3, 0, 1, 2, 3, -1, -1, -1]); assert.equal(new Set(core.KEYS.flat()).size, core.KEYS.flat().length); });

/* ---------- the endless game ---------- */
test('endless: nothing moves before the first key, each right key plays the next note, one wrong key or waiting too long ends it', () => {
  const start = () => core.create({ seed: 3, options: { mode: 'endless', songs: STANDINS } }), wait = (state, seconds) => { for (let i = 0; i < seconds / STEP; i++) core.step(state, {}); };
  let s = start(); wait(s, 30); assert.equal(core.result(s), null); const lane = () => s.tiles[s.n].lane; core.act(s, { t: 'down', lane: (lane() + 1) % 4 }); assert.equal(core.result(s), null, 'a fumble before the first note is nothing');
  const out = core.act(s, { t: 'down', lane: lane() }); assert.equal(out[0].t, 'play'); assert.ok(out[0].note.string >= 0); assert.equal(s.score, 1); core.act(s, { t: 'down', lane: lane() }); core.act(s, { t: 'down', lane: (lane() + 1) % 4 }); assert.deepEqual([core.result(s).why, core.result(s).score, core.result(s).ok], ['wrong', 2, true]);
  s = start(); core.act(s, { t: 'down', lane: lane() }); wait(s, core.FIRST + 0.1); assert.equal(core.result(s).why, 'slow'); assert.ok(core.patience(300) < core.patience(100) && core.patience(100) < core.patience(1));
});
test('endless: it gets faster until nobody keeps up, and a quicker hand gets farther', () => {
  const list = Object.values(WALKERS).map((one) => { const all = seeds(24).map((seed) => play(one, { songs: STANDINS, seed })); assert.ok(all.every((r) => r.why), 'every run ends'); return mean(all.map((r) => r.score)); }); assert.deepEqual(list, [...list].sort((a, b) => a - b)); assert.ok(list[0] > 25, `${list}`); assert.ok(list[3] < 400);
  const state = core.create({ seed: 1, options: { mode: 'endless', songs: STANDINS } }), r = finish(state, core.bot(0.9)); assert.ok(r.score > 60, `the bot plays ${r.score}`); assert.ok(Number.isInteger(r.score));
});
test('every word on the screen is short', () => { for (const clean of [0, 0.5, 0.7, 0.85, 0.95, 1]) { const { word, text } = core.verdict({ clean, share: clean, perfect: 3, good: 0, half: 0, of: 9, chain: 2, let: 0, why: 'end' }); assert.ok(word.split(' ').length <= 4 && text.length < 60 && /^[\x20-\x7e]+$/.test(word + text)); } });
