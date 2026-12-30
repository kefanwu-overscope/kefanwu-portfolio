// The rules of the solo game: tiles run to a line in four lanes, a key for each lane plays them, and the guitar's solo sounds as long as one hits.
// No THREE, no DOM, no sound, no clock of its own. The song comes in as plain data (its shape: solo.md), the band hears what happened as a short list.
//
// The band plays the solo exactly in time by itself; a player opens and shuts its channel. So a late finger never makes the music late.
//   step(state, { clock, events })   one STEP. clock: the song time that is heard now (without it the time runs by STEP: bots, tests). events: presses, as below
//   act(state, event)                the same presses at once, from the key's own event. Returns the list for the band
//     { t: 'down', lane, at? } { t: 'up', lane, at? }   at: song time heard at that moment     { t: 'pause' } { t: 'resume' }  (then start the band at state.from)   { t: 'delay', seconds }  the setting
//   take(state)                      the list for the band since the last time: hit, miss, let, stray, open, end; in the endless game also play
//   state.events                     what deserves a reaction on the screen, numbered (n counts up): perfect good half miss let held stray times drop low mend measured end
// Numbers without another note were chosen for play and tried with the simulated players of tools/play-tests/solo-people.mjs.

export const STEP = 1 / 120;
export const LANES = 4;
export const KEYS = Object.freeze([['KeyD', 'ArrowLeft'], ['KeyF', 'ArrowDown'], ['KeyJ', 'ArrowUp'], ['KeyK', 'ArrowRight']].map(Object.freeze));
export const laneOf = (code) => KEYS.findIndex((list) => list.includes(code));

// look: seconds from a tile's coming into sight to the line. perfect, good: seconds early or late. gap: least seconds between two tiles; finger: between two of one finger.
// most: tiles a second, over any three seconds. hole: a longer wait than this is filled. double: least seconds between two double tiles (0: none), air: nothing else that near them.
// mends: one single miss closes the solo only for a moment. crowd: how much of its favour a second of playing wins and a second of missing
// loses, so that a dense bar is not harder on anyone than a wide one; stray: what a key without a tile costs, at most once in STRAYS seconds (null: nobody leaves).
export const LEVELS = Object.freeze({
  easy: { label: 'Easy', look: 1.9, perfect: 0.06, good: 0.14, gap: 0.38, finger: 0.5, most: 2.5, hole: 1.1, lanes: 3, double: 0, air: 0, points: 50000, mends: true, crowd: null },
  normal: { label: 'Normal', look: 1.6, perfect: 0.05, good: 0.12, gap: 0.17, finger: 0.32, most: 4.2, hole: 0.8, lanes: 4, double: 1.5, air: 0.3, points: 75000, mends: true, crowd: { hit: 0.08, miss: 0.1, stray: 0.035 } },
  hard: { label: 'Hard', look: 1.3, perfect: 0.042, good: 0.1, gap: 0.085, finger: 0.24, most: 7.5, hole: 0, lanes: 4, double: 0.18, air: 0.18, points: 100000, mends: false, crowd: { hit: 0.055, miss: 0.12, stray: 0.035 } },
});
for (const rule of Object.values(LEVELS)) Object.freeze(rule);
export const TOUCH = 1.3; // a finger on glass: this much more time, early and late
export const CHAIN = 6, TIMES = 4; // every six in a row one more, up to four times the points
export const GOOD = 0.7, HALF = 0.5, STRAY = 0.5, STRAYS = 0.12; // shares of a tile's points: a good one, one key of two, and what a key without a tile takes away
export const HOLD = 0.42, SLIP = 0.12, TAIL = 0.15; // a note this long is a long tile; a finger may slip off it this long; let go this near its end it counts as whole
export const RING = 0.9; // seconds from the last note's end to the end of the run
export const MEND = 0.35; // seconds after which a single miss is forgiven and the solo goes on by itself
export const FAVOUR = 0.6, LOW = 0.25; // the crowd's favour at the start, and where it is called low
export const EIGHT = 8, MOST_DELAY = 0.12, CATCH = 0.12, ALONE = 0.3; // the player's own delay: from the first eight hits, at most this much, caught this much outside the good time meanwhile; a hit with a stray key this near says nothing
export const MOST_SET = 0.25; // the setting for the delay goes this far, early and late, for loudspeakers that are later than the measurement can catch
export const POST = 0.04; // a key pressed in time may be told late by a busy page: a tile is given up this much after its time
export const STALE = 30; // steps for which a clock far ahead of a new start is not believed
export const ENOUGH = 0.4; // a song that came to its end counts as played from this share on: tiles played, of all tiles and stray keys together
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), round = (x) => Math.round(x * 1e4) / 1e4 + 0; // (+ 0: no minus zero, which plain data cannot keep)

// ---- from a solo to tiles: chart(song, level) is the same every time ----
const SAME = 2e-3; // two times this near are one (songs round their times)
const opens = (notes, k) => k === 0 || (notes[k].phrase ?? notes[k].at - notes[k - 1].at - notes[k - 1].long > 0.3); // the first note after a breath
const pitch = (n) => n.midi ?? [40, 45, 50, 55, 59, 64][n.string] + n.fret;
// how much weight a place in the beat has: on the beat 1, half way 0.5, the second and the last quarter little, the last least
const grid = (beat) => { if (beat === undefined) return 0.3; const f = ((beat % 1) + 1) % 1, near = (x) => Math.abs(f - x) < 0.03; return near(0) || near(1) ? 1 : near(0.5) ? 0.5 : near(0.25) ? 0.25 : near(0.75) ? 0.15 : 0.3; };
// 1 carries the tune, 2 also the notes between, 3 every note that is struck. The song says it; a song that does not is read by rule.
const rank = (notes, k, marked) => { const n = notes[k]; if (marked) return n.tile || 0; return grid(n.beat) === 1 || n.long >= 0.5 || opens(notes, k) ? 1 : grid(n.beat) === 0.5 || n.long >= 0.25 ? 2 : 3; };
const strong = (n) => !!(n.accent || n.also?.length);

export function chart(song, level = 'easy') {
  const rule = LEVELS[level] || LEVELS.easy, last = { easy: 1, normal: 2, hard: 3 }[level] || 1, { notes } = song, marked = notes.some((n) => n.tile), ranks = notes.map((unused, k) => rank(notes, k, marked)), all = notes.map((unused, k) => k);
  const worth = notes.map((n, k) => (ranks[k] ? [0, 3, 1.7, 1][ranks[k]] + 0.4 * grid(n.beat) + 0.3 * Math.min(1, n.long / 0.6) + (opens(notes, k) ? 0.4 : 0) + (strong(n) ? 0.4 : 0) - (n.how && n.how !== 'pick' ? 0.3 : 0) : 0));
  let kept = dearest(notes, worth, all.filter((k) => ranks[k] && ranks[k] <= last), rule.gap);
  if (rule.hole && last < 3) { // a long wait between two tiles is filled from the next level's notes
    const free = Math.max(rule.gap, 0.45 * rule.hole), more = [];
    kept.forEach((k, j) => {
      const to = kept[j + 1]; if (to === undefined || notes[to].at - notes[k].at < rule.hole) return;
      more.push(...dearest(notes, worth, all.filter((i) => i > k && i < to && ranks[i] === last + 1 && notes[i].at - notes[k].at >= free - SAME && notes[to].at - notes[i].at >= free - SAME), free));
    });
    kept = [...kept, ...more].sort((a, b) => a - b);
  }
  const pairs = accents(notes, worth, kept, rule); // two keys at once: the notes close round them go, so that both fingers are free
  kept = kept.filter((k) => pairs.has(k) || ![...pairs].some((p) => Math.abs(notes[p].at - notes[k].at) < rule.air - SAME));
  kept = thin(notes, worth, kept, rule.most, pairs);
  let seen = -1;
  const tiles = kept.map((i, k) => {
    const n = notes[i], next = notes[kept[k + 1]]?.at ?? Infinity, end = Math.min(n.at + n.long, next - 0.1); let first = false; for (let j = seen + 1; j <= i; j++) first ||= opens(notes, j); seen = i;
    return { k, i, at: n.at, end: n.long >= HOLD && end - n.at >= 0.32 ? round(end) : 0, first, lane: 0, twin: pairs.has(i) ? 0 : -1 };
  });
  lay(tiles, (tile) => notes[tile.i], rule); twins(tiles, rule); return tiles;
}
// Of these notes (a list of places) the dearest set in which no two are nearer than `gap`.
function dearest(notes, worth, list, gap) {
  const sum = [0], from = [], kept = []; let p = 0;
  list.forEach((k, j) => { while (p < j && notes[list[p]].at <= notes[k].at - gap + SAME) p++; from[j] = p; sum[j + 1] = Math.max(sum[j], sum[p] + worth[k]); });
  for (let j = list.length; j > 0;) if (sum[j] === sum[j - 1]) j--; else { kept.push(list[j - 1]); j = from[j - 1]; }
  return kept.reverse();
}
// Which kept notes take two keys: struck chords first (two strings, two keys), not nearer to each other than `double`; then strong accents, seldom enough to stay something special.
const SELDOM = 1.2;
function accents(notes, worth, kept, rule) {
  const pairs = new Set(); if (!rule.double) return pairs; const marked = notes.some(strong), taken = [], struck = (k) => !!notes[k].also?.length;
  for (const k of kept.filter((i) => (marked ? strong(notes[i]) : worth[i] >= 3.9)).sort((x, y) => struck(y) - struck(x) || worth[y] - worth[x] || x - y)) {
    const apart = struck(k) ? rule.double : Math.max(rule.double, SELDOM); if (!taken.some((at) => Math.abs(at - notes[k].at) < apart - SAME)) { pairs.add(k); taken.push(notes[k].at); }
  }
  return pairs;
}
// Never more than a hand can do over some seconds: the cheapest go, and of equals the one farthest from the last that went, so that the holes lie evenly.
// In running sixteenths that is the last of each beat: three quick ones and a breath.
const OVER = 3;
function thin(notes, worth, kept, most, pairs) {
  const list = [...kept], gone = [], lonely = (k) => Math.min(9, ...gone.map((at) => Math.abs(at - notes[k].at)));
  for (let j = 0; j < list.length;) {
    const from = notes[list[j]].at, inside = list.filter((k) => notes[k].at >= from && notes[k].at < from + OVER - SAME); if (inside.length - 1 <= most * OVER) { j++; continue; } // (the gaps count, not the tiles)
    const loose = inside.slice(1).filter((k) => !pairs.has(k)); if (!loose.length) { j++; continue; }
    const least = Math.min(...loose.map((k) => worth[k])) + 1e-6, one = loose.filter((k) => worth[k] <= least).reduce((x, y) => (lonely(y) > lonely(x) + SAME ? y : x)); list.splice(list.indexOf(one), 1); gone.push(notes[one].at);
  }
  return list;
}

// The lanes follow the tune: up is right, down is left, a step to the neighbour, a leap farther. Where the hand changes to another string the fingers may start again, as on
// the neck. No finger comes again sooner than `finger`, also not with one tile between. The cheapest way through the whole song is searched, two tiles deep.
const LEAP = (d) => (d <= 2 ? 1 : d <= 6 ? 1.5 : 2.4), NEVER = 1e6;
function lay(tiles, note, rule) {
  if (!tiles.length) return; const high = tiles.map((t) => pitch(note(t))), sorted = [...high].sort((a, b) => a - b), middle = sorted[sorted.length >> 1], phrases = [], place = [];
  tiles.forEach((t, k) => { if (!k || t.first) phrases.push([]); phrases.at(-1).push(k); });
  for (const list of phrases) { // where a tile would like to lie: as high in the lanes as its note among its neighbours
    const mean = list.reduce((sum, k) => sum + high[k], 0) / list.length, set = rule.lanes >= LANES ? [0, 1, 2, 3] : mean < middle ? [0, 1, 2] : [1, 2, 3], lo = set[0], hi = set.at(-1);
    for (const k of list) {
      const near = list.filter((j) => Math.abs(j - k) <= 8).map((j) => high[j]), low = Math.min(...near), wide = Math.max(...near) - low;
      const want = wide < 5 ? (lo + hi) / 2 + (high[k] - low - wide / 2) * 0.4 : lo + (hi - lo) * (high[k] - low) / wide; place[k] = [0, 1, 2, 3].map((b) => (set.includes(b) ? 0.25 * (b - want) ** 2 : 1e4));
    }
  }
  const move = (a, b, k) => { // from lane a to lane b at tile k
    const gap = tiles[k].at - tiles[k - 1].at; if (a === b && gap < rule.finger - SAME) return NEVER; if (tiles[k].first) return a === b ? 0.2 : 0;
    const d = high[k] - high[k - 1], way = (b - a) * Math.sign(d); if (d === 0) return a === b ? 0 : gap < rule.finger ? 0.2 * Math.abs(Math.abs(b - a) - 1) : 1.4;
    if (way > 0) return 0.35 * Math.abs(way - LEAP(Math.abs(d))); if (way === 0) return 1.7;
    const p = note(tiles[k - 1]), n = note(tiles[k]); return (n.string !== p.string && Math.sign(n.fret - p.fret) !== Math.sign(d) ? 1.1 : 2.6) + 0.1 * Math.abs(way);
  };
  let cost = Array.from({ length: LANES * LANES }, (unused, i) => place[0][i % LANES] + (i < LANES ? 0 : NEVER)); const back = []; // [a * 4 + b]: the last two tiles lie in lanes a and b
  for (let k = 1; k < tiles.length; k++) {
    const next = new Array(16).fill(Infinity), way = new Array(16).fill(0), again = k > 1 && tiles[k].at - tiles[k - 2].at < rule.finger - SAME;
    for (let b = 0; b < LANES; b++) for (let c = 0; c < LANES; c++) { const step2 = move(b, c, k) + place[k][c]; for (let a = 0; a < LANES; a++) { const sum = cost[a * 4 + b] + step2 + (again && a === c ? NEVER : 0); if (sum < next[b * 4 + c]) { next[b * 4 + c] = sum; way[b * 4 + c] = a; } } }
    cost = next; back[k] = way;
  }
  let pair = cost.indexOf(Math.min(...cost)); for (let k = tiles.length - 1; k >= 0; k--) { tiles[k].lane = pair % 4; if (k) pair = back[k][pair] * 4 + (pair >> 2); }
}
// The second key of a double tile: two lanes away if it can be, never one that a finger has just left or needs next.
function twins(tiles, rule) {
  tiles.forEach((t, k) => {
    if (t.twin < 0) return; const busy = tiles.slice(Math.max(0, k - 4), k + 5).filter((o) => o !== t && Math.abs(o.at - t.at) < Math.min(rule.finger, 0.2) - SAME).flatMap((o) => (o.k < k ? [o.lane, o.twin] : [o.lane]));
    t.twin = [0, 1, 2, 3].filter((b) => b !== t.lane && !busy.includes(b)).sort((a, b) => Math.abs(Math.abs(a - t.lane) - 2) - Math.abs(Math.abs(b - t.lane) - 2) || a - b)[0] ?? -1;
  });
}

// ---- a song of our own for a first try, a test or a bench without songs: a scale up and down, no piece of music ----
export const SCALE = (() => {
  const beat = 0.6, places = [[2, 5], [2, 7], [3, 5], [3, 7], [4, 5], [4, 8], [5, 5], [5, 8], [5, 5], [4, 8], [4, 5], [3, 7], [3, 5], [2, 7], [2, 5], [2, 7]], notes = places.map(([string, fret], i) => ({ i, at: round(i * beat), long: i === 15 ? 1.8 : 0.56, beat: i, beats: i === 15 ? 3 : 1, string, fret, strength: 0.7, phrase: i % 8 === 0 }));
  return Object.freeze({ key: 'scale', name: 'Scale', seconds: 11.4, lead: 4 * beat, bars: Object.freeze([0, 2.4, 4.8, 7.2, 9.6]), notes: Object.freeze(notes.map(Object.freeze)) });
})();

// ---- the endless game: nothing moves until one plays, and the time for the next tile grows short ----
export const FIRST = 1.5, SHORT = 0.1, PACE = 110, ROWS = 5; // seconds for the second tile, for a tile at last (nobody keeps that up: every run ends), how many tiles that takes; rows of tiles in sight
export const patience = (n) => SHORT + (FIRST - SHORT) * Math.exp(-n / PACE);
function medley(songs, seed) { // passages of about forty notes, the songs taking turns
  const parts = songs.map((one) => { const list = [[]]; one.notes.forEach((n, k) => { if (list.at(-1).length >= 32 && (opens(one.notes, k) || list.at(-1).length >= 48)) list.push([]); list.at(-1).push(n); }); return list; }), out = [], turn = seed % songs.length;
  for (let round2 = 0; round2 < Math.max(...parts.map((p) => p.length)); round2++) for (let s = 0; s < songs.length; s++) { const w = (s + turn) % songs.length, part = parts[w][round2]; if (!part) continue; part.forEach((n, j) => out.push({ k: out.length, song: songs[w].key, i: n.i, at: n.at, first: j === 0 || opens(songs[w].notes, songs[w].notes.indexOf(n)), lane: 0, twin: -1, note: { string: n.string, fret: n.fret, long: Math.min(1.6, n.long), strength: n.strength ?? 0.7, bend: n.bend || null, vib: n.vib || null, also: n.also || null } })); }
  lay(out.map((t, k) => { t.at = k; return t; }), (t) => t.note, { lanes: LANES, finger: 0 }); return out;
}

// ---- the run ----
// options: mode 'song' (first) or 'endless'; song, or songs for the endless game; level; touch: fingers on glass; delay: the visitor's own setting in seconds (late is positive);
// own: the delay measured in an earlier run (result().own), so that it is right from the first tile.
export function create({ seed = 1, options = {} } = {}) {
  const endless = options.mode === 'endless', song = options.song || options.songs?.[0] || SCALE, level = LEVELS[options.level] ? options.level : 'easy', rule = LEVELS[level], lead = song.lead ?? 0, tiles = endless ? medley(options.songs?.length ? options.songs : [song], seed >>> 0) : chart(song, level);
  const state = { play: 'solo', mode: endless ? 'endless' : 'song', level, touch: !!options.touch, key: endless ? null : song.key, time: 0, at: endless ? 0 : Math.min(-lead, (tiles[0]?.at ?? 0) - rule.look - 0.3), score: 0, raw: 0, chain: 0, times: 1, longest: 0,
    open: true, crowd: endless || !rule.crowd ? null : FAVOUR, count: { perfect: 0, good: 0, half: 0, miss: 0, stray: 0, let: 0 }, first: 0, holding: -1, down: [0, 0, 0, 0], met: -99, misses: 0, mendAt: null, strayAt: -9,
    delay: { set: clamp(options.delay || 0, -MOST_SET, MOST_SET), own: clamp(options.own || 0, -MOST_DELAY, MOST_DELAY), list: [], known: false, hit: -9, stray: -9 }, from: null, place: null, jump: true, stale: 0, last: null, done: null, told: 0, events: [], out: [],
    next: 0, sounding: -1, dead: false, since: 0, strings: Array.from({ length: 6 }, () => ({ fret: 0, bend: 0, ring: 0, since: -1, pluck: 0.17, dies: 0 })),
    lead, seconds: Math.min(song.seconds ?? Infinity, Math.max(song.notes.at(-1).at + song.notes.at(-1).long, tiles.at(-1)?.end || tiles.at(-1)?.at || 0) + RING), // (the run's end, not the song's: nobody waits before empty lanes for the last chord to die, it rings on under the result)
    bars: [...(song.bars || [])], tiles, notes: endless ? [] : song.notes.map(({ at, long, string, fret, strength = 0.7, bend = null, vib = null, also = null }) => ({ at, long, string, fret, strength, bend, vib, also, k: -1 })), full: 0, n: 0, fuse: 0, fuseOf: 0 };
  if (endless) return state;
  tiles.forEach((t, k) => { state.notes[t.i].k = k; Object.assign(t, { state: 0, span: round(k ? Math.min(0.5, t.at - tiles[k - 1].at) : 0.5), got: 0, grade: 0, off: 0, held: 0, times: 1, slip: null, room: Infinity }); for (const o of [...tiles.slice(Math.max(0, k - 12), k), ...tiles.slice(k + 1, k + 13)]) if (covers(o, t.lane) || (t.twin >= 0 && covers(o, t.twin))) t.room = Math.min(t.room, Math.abs(o.at - t.at)); if (t.room === Infinity) t.room = 9; });
  tiles.forEach((t, k) => { state.full += timesOf(k) * (size(t) + long(t)); }); return state; // what a run without a fault adds up to
}
const covers = (t, lane) => t.lane === lane || t.twin === lane, both = (t) => (1 << t.lane) | (t.twin >= 0 ? 1 << t.twin : 0);
const size = (t) => (t.twin >= 0 ? 2 : 1), long = (t) => (t.end ? Math.min(1.5, t.end - t.at) : 0), timesOf = (chain) => 1 + Math.min(TIMES - 1, Math.floor(chain / CHAIN));
const lag = (state) => state.delay.set + state.delay.own, wide = (state) => (state.touch ? TOUCH : 1);
// How early or late still counts. Until the delay is known a little more, but never into the next tile of the same lane.
const reach = (state, t) => { const good = LEVELS[state.level].good * wide(state); return state.delay.known ? good : Math.max(good, Math.min(good + CATCH, 0.45 * t.room)); };
function tell(state, type, more = {}) { state.events.push({ n: ++state.told, type, at: round(state.at), ...more }); if (state.events.length > 24) state.events.shift(); }
const total = (state) => { state.raw = Math.max(0, state.raw); state.score = Math.min(LEVELS[state.level].points, Math.round(LEVELS[state.level].points * state.raw / (state.full || 1))); };
function over(state, out, why) { if (state.done) return; state.done = { why, at: round(state.at) }; if (why === 'crowd') out.push({ t: 'end' }); tell(state, 'end', { why }); }
function favour(state, out, by) { if (state.crowd === null) return; const was = state.crowd; state.crowd = clamp(was + by, 0, 1); if (was >= LOW && state.crowd < LOW) tell(state, 'low'); if (state.crowd <= 0) over(state, out, 'crowd'); }
function snap(state) { if (state.times > 1) tell(state, 'drop', { from: state.times }); state.chain = 0; state.times = 1; } // the chain breaks

function press(state, out, lane, at) {
  state.down[lane]++; if (state.done) return; if (state.mode === 'endless') { pick(state, out, lane); return; }
  const time = at - lag(state), held = state.tiles[state.holding], rule = LEVELS[state.level]; if (held && held.slip !== null && covers(held, lane)) { held.slip = null; return; } // the finger is back on the long tile
  let t = null; for (let k = state.first; k < state.tiles.length; k++) { const o = state.tiles[k]; if (o.at - time > 0.5) break; if (o.state === 0 && covers(o, lane) && !(o.got & (1 << lane)) && Math.abs(time - o.at) <= reach(state, o)) { t = o; break; } }
  if (!t) { stray(state, out, lane, time, rule); return; }
  const off = time - t.at, grade = Math.abs(off) <= rule.perfect * wide(state) ? 2 : 1;
  if (!t.got) {
    out.push({ t: 'hit', i: t.i, late: round(at - t.at) }); state.open = true; state.met = Math.max(state.met, t.at); state.misses = 0; state.mendAt = null; if (!state.delay.known) measure(state, off, time);
    if (state.dead && state.sounding >= t.i) strike(state, state.sounding); // (late: the band strikes what runs now, so the neck shows that)
  }
  t.off = round(off); t.got |= 1 << lane; if (t.got !== both(t)) { t.grade = grade; return; } // (one key of two)
  t.grade = t.twin >= 0 ? Math.min(grade, t.grade) : grade; t.state = 1; if (held) shut(state, held, 1);
  t.times = state.times; state.raw += t.times * size(t) * (t.grade === 2 ? 1 : GOOD); state.count[t.grade === 2 ? 'perfect' : 'good']++; if (t.end) state.holding = t.k;
  state.chain++; state.longest = Math.max(state.longest, state.chain); state.times = timesOf(state.chain); total(state); favour(state, out, rule.crowd?.hit * t.span * (t.grade === 2 ? 1 : 0.7));
  state.last = { word: t.grade === 2 ? 'Perfect' : 'Good', lane, off: t.off, at: state.at }; tell(state, t.grade === 2 ? 'perfect' : 'good', { k: t.k, lane, twin: t.twin, off: t.off, chain: state.chain }); if (state.times > t.times) tell(state, 'times', { times: state.times });
}
// The player's own delay (ears, eyes, hand, wires): the middle one of the first eight hits. Hits lie before it is known in a wider catch, else a late player would never be
// measured. The more they scatter the less of it is believed: eight unsteady hits say little. Whoever hammers is not measured at all.
function measure(state, off, time) {
  const { delay } = state; if (time - delay.stray < ALONE) return; delay.list.push(round(off)); delay.hit = time; if (delay.list.length < EIGHT) return;
  const s = [...delay.list].sort((a, b) => a - b), middle = (s[EIGHT / 2 - 1] + s[EIGHT / 2]) / 2, unsure = 0.33 * (s[EIGHT - 2] - s[1]); // (from the second to the seventh is 1.7 scatters; the middle of eight lies off by 0.44 of one)
  delay.own = round(clamp(delay.own + middle * middle * middle / (middle * middle + unsure * unsure || 1), -MOST_DELAY, MOST_DELAY)); delay.known = true; tell(state, 'measured', { own: delay.own });
}
function doubt(state, time) { const { delay } = state; delay.stray = round(time); if (!delay.known && delay.list.length && time - delay.hit < ALONE) { delay.list.pop(); delay.hit = -9; } }
function stray(state, out, lane, time, rule) { // a key where no tile is. Before the first tile is in sight, after the last, and in a passage that is played again it is nothing
  if (state.place !== null || time < (state.tiles[0]?.at ?? 0) - 1 || state.first >= state.tiles.length) return;
  state.count.stray++; snap(state); state.raw -= STRAY; total(state); const n = state.notes[Math.max(0, state.sounding)]; out.push({ t: 'stray', string: n.string, fret: n.fret }); doubt(state, time);
  if (state.at - state.strayAt >= STRAYS) { state.strayAt = state.at; favour(state, out, -(rule.crowd?.stray || 0)); tell(state, 'stray', { lane }); }
}
function lose(state, out, t) {
  const rule = LEVELS[state.level];
  if (t.got) { t.state = 3; t.grade = 1; state.raw += state.times * size(t) * HALF * GOOD; state.count.half++; snap(state); total(state); state.last = { word: 'Half', lane: t.lane, off: t.off, at: state.at }; tell(state, 'half', { k: t.k, lane: t.lane, twin: t.twin }); return; } // one key of two: the note sounds, half the points, the chain starts again
  t.state = 2; state.count.miss++; snap(state);
  if (state.met < t.at) { // (a later tile that was met keeps the solo sounding: only the points and the chain are gone)
    state.misses++; state.open = false; state.mendAt = rule.mends && state.misses === 1 ? state.at + MEND : null; out.push({ t: 'miss', i: t.i }); if (state.sounding >= 0) { damp(state, state.notes[state.sounding], 0.06); state.dead = true; }
  }
  state.last = { word: 'Miss', lane: t.lane, off: 0, at: state.at }; tell(state, 'miss', { k: t.k, lane: t.lane, twin: t.twin }); favour(state, out, -(rule.crowd?.miss || 0) * t.span);
}
function pay(state, t, share) { if (share <= t.held) return; state.raw += t.times * long(t) * (share - t.held); t.held = share; total(state); }
function shut(state, t, share) { pay(state, t, share); t.slip = null; if (state.holding === t.k) state.holding = -1; }
function hold(state, out) { // the long tile under a finger
  const t = state.tiles[state.holding]; if (!t) return; const time = state.at - lag(state), on = state.down[t.lane] > 0 || (t.twin >= 0 && state.down[t.twin] > 0); if (on) t.slip = null; else t.slip ??= time;
  pay(state, t, clamp((Math.min(time, t.slip ?? time) - t.at) / (t.end - t.at), 0, 1));
  if (time >= t.end || (t.slip !== null && t.slip >= t.end - TAIL)) { shut(state, t, 1); tell(state, 'held', { k: t.k, lane: t.lane }); }
  else if (time - (t.slip ?? time) > SLIP) { t.slip = null; state.holding = -1; state.count.let++; out.push({ t: 'let', i: t.i }); damp(state, state.notes[t.i], 0.12); state.last = { word: 'Let go', lane: t.lane, off: 0, at: state.at }; tell(state, 'let', { k: t.k, lane: t.lane }); }
}
function pick(state, out, lane) { // the endless game: the next tile, or the end
  const t = state.tiles[state.n % state.tiles.length]; if (t.lane !== lane) { if (!state.n) return; state.last = { word: 'Wrong key', lane, off: 0, at: state.at }; over(state, out, 'wrong'); return; }
  out.push({ t: 'play', song: t.song, i: t.i, note: t.note }); state.n++; state.score = state.longest = state.n; state.fuse = state.fuseOf = patience(state.n); state.since = state.time; ring(state, t.note); tell(state, 'note', { lane, n2: state.n }); if (state.n % 50 === 0) tell(state, 'fifty', { notes: state.n });
}

// ---- the neck: which string sounds at which fret, for the drawing (the fields guitar-strings.js reads) ----
const OPEN = [13, 12, 11, 9, 8, 7]; // the open strings' dying times, as in guitar-dsp.js
const places = (n) => [[n.string, n.fret], ...(n.also || [])]; // the strings that sound with this note
function ring(state, n, v = n.strength) {
  for (const s of state.strings) if (s.ring > 0) s.dies = Math.min(s.dies, 0.2);
  for (const [string, fret] of places(n)) Object.assign(state.strings[string], { fret, bend: 0, ring: v, since: state.time, dies: OPEN[string] * 2 ** (-0.7 * fret / 12) / (fret ? 1.35 : 1) });
}
const damp = (state, n, seconds) => { for (const [string] of places(n)) state.strings[string].dies = Math.min(state.strings[string].dies, seconds); };
function strike(state, i) { state.dead = false; state.sounding = i; ring(state, state.notes[i]); }
const curve = (list, t) => { if (!list?.length) return 0; let k = 0; while (k < list.length && list[k][0] <= t) k++; if (!k) return 0; const a = list[k - 1], b = list[k]; return b ? a[1] + (b[1] - a[1]) * (t - a[0]) / Math.max(1e-6, b[0] - a[0]) : a[1]; };
const bent = (n, t) => curve(n.bend, t) + (n.vib && t > n.vib.from && t < n.long ? n.vib.depth * 0.5 * (1 - Math.cos(2 * Math.PI * n.vib.rate * (t - n.vib.from))) : 0);
export const current = (state) => (state.mode === 'endless' ? (state.n ? state.tiles[(state.n - 1) % state.tiles.length].note : null) : state.notes[state.sounding] || null);
const age = (state, n) => (state.mode === 'endless' ? state.time - state.since : state.at - n.at);
// the fret that a finger holds on a string now, 0 for none: held(k) of strings.update()
export const heldFret = (state, string) => { const n = current(state); return n && age(state, n) < n.long + 0.03 ? places(n).find(([one]) => one === string)?.[1] ?? 0 : 0; };
function neck(state) {
  if (state.mode !== 'endless') while (state.next < state.notes.length && state.notes[state.next].at <= state.at) { const i = state.next++; if (state.open || state.tiles[state.notes[i].k]?.got) strike(state, i); else { state.sounding = i; state.dead = true; ring(state, state.notes[i], 0.14); damp(state, state.notes[i], 0.07); } } // (shut: a dull dead stroke)
  const n = current(state), t = n ? age(state, n) : 0; if (n) { const s = state.strings[n.string]; s.bend = round(bent(n, t)); if (t > n.long) damp(state, n, 0.3); }
  for (const s of state.strings) if (s.ring > 0) { s.ring *= 10 ** (-3 * STEP / Math.max(0.05, s.dies)); if (s.ring < 1e-3) { s.ring = 0; s.bend = 0; } }
}

// ---- a pause: the song goes back to the start of its bar; up to the place of the pause the guitar plays by itself, and nothing is judged twice ----
function rest(state) { const t = state.tiles[state.holding]; if (t) shut(state, t, 1); state.holding = -1; state.down.fill(0); if (state.mode !== 'endless') state.place = Math.max(state.place ?? -Infinity, state.at); } // (a pause lifts all keys: a held tile counts as held)
function resume(state, out) {
  state.down.fill(0); if (state.mode === 'endless') { state.fuse = state.fuseOf; return; } const place = state.place ?? state.at; state.from = state.bars.filter((b) => b <= place).at(-1) ?? -state.lead; if (state.from > place) state.from = place;
  state.place = place; state.at = state.from; state.jump = true; state.stale = 0; state.next = state.notes.findIndex((n) => n.at >= state.from - 1e-6); if (state.next < 0) state.next = state.notes.length; state.sounding = -1; state.dead = false; state.open = true; state.misses = 0; state.mendAt = null; out.push({ t: 'open' });
}

export function act(state, event) {
  const out = [], given = Number.isFinite(event.at) && Math.abs(event.at - state.at) < 0.3 ? event.at : state.at;
  if (event.t === 'down' && event.lane >= 0 && event.lane < LANES) press(state, out, event.lane, given); else if (event.t === 'up' && event.lane >= 0 && event.lane < LANES) state.down[event.lane] = Math.max(0, state.down[event.lane] - 1); else if (event.t === 'pause') rest(state); else if (event.t === 'resume') resume(state, out); else if (event.t === 'delay') state.delay.set = clamp(event.seconds || 0, -MOST_SET, MOST_SET);
  return out;
}
export function step(state, input = {}) {
  state.time += STEP; const out = [];
  if (state.mode === 'endless') { state.at += STEP; for (const e of input.events || []) out.push(...act(state, e)); if (state.n && !state.done) { state.fuse -= STEP; if (state.fuse <= 0) { state.fuse = 0; state.last = { word: 'Too slow', lane: state.tiles[state.n % state.tiles.length].lane, off: 0, at: state.at }; over(state, out, 'slow'); } } neck(state); keep(state, out); return; }
  if (!Number.isFinite(input.clock)) state.at += STEP;
  else if (!state.jump) state.at = Math.max(state.at, input.clock);
  else if (input.clock <= state.at + 1 || ++state.stale > STALE) { state.at = input.clock; state.jump = false; state.stale = 0; } // (at a start and after a pause the clock may jump; one that is far ahead is still the last run's)
  if (state.place !== null && state.at >= state.place) state.place = null;
  for (const e of input.events || []) out.push(...act(state, e));
  if (!state.done) {
    hold(state, out); const time = state.at - lag(state), good = LEVELS[state.level].good;
    while (state.first < state.tiles.length && state.tiles[state.first].state) state.first++;
    for (let k = state.first; k < state.tiles.length && !state.done; k++) { const t = state.tiles[k]; if (t.at + good >= time) break; if (!t.state && time > t.at + reach(state, t) + POST) lose(state, out, t); }
    if (state.mendAt !== null && state.at >= state.mendAt) { state.mendAt = null; state.open = true; out.push({ t: 'open' }); tell(state, 'mend'); }
    if (state.at >= state.seconds) over(state, out, 'end');
  }
  neck(state); keep(state, out);
}
function keep(state, out) { if (!out.length) return; state.out.push(...out); if (state.out.length > 240) state.out.splice(0, 120); } // (nobody listens: a test, or no sound)
export const take = (state) => state.out.splice(0);

export function result(state) {
  if (!state.done) return null; const { count, done } = state;
  if (state.mode === 'endless') return { ok: true, score: state.n, mode: 'endless', notes: state.n, why: done.why, seconds: round(state.time) };
  const of = state.tiles.length, played = count.perfect + count.good + HALF * count.half, share = played / Math.max(1, of), clean = played / Math.max(1, of + count.stray); // (clean: stray keys count against it, so that hammering is no solo)
  const score = count.stray > of ? 0 : state.score; // (more keys beside the tiles than there are tiles: no points, so that hammering is nobody's best score)
  return { ok: done.why === 'end' && clean >= ENOUGH, score, mode: 'song', key: state.key, level: state.level, why: done.why, share: round(share), clean: round(clean), of, ...count, chain: state.longest, own: state.delay.own, seconds: done.at };
}
// The words of the end: short, never a reproach.
export function verdict(r) {
  if (r.mode === 'endless') return { word: `${r.notes} notes`, text: r.why === 'slow' ? 'The next tile waited too long.' : 'One wrong key ends it.' }; const played = r.perfect + r.good + r.half, text = `${played} of ${r.of} notes, ${r.chain} in a row.`;
  if (r.why === 'crowd') return { word: 'Lost the crowd', text }; if (r.clean >= 1 && !r.let) return { word: 'Every note', text };
  return { word: r.clean >= 0.93 ? 'Encore' : r.clean >= 0.8 ? 'Great solo' : r.clean >= 0.6 ? 'Good solo' : r.clean >= ENOUGH ? 'You got through' : 'The band carried it', text };
}

// ---- for the picture ----
// The tiles in sight. y: 0 where they come in, 1 on the line, more behind it; end: the same for the far end of a long tile. now: the song time heard (band.now()), smoother than the steps.
export function drawn(state, now = state.at, look = LEVELS[state.level].look) {
  const list = [];
  if (state.mode === 'endless') { for (let j = -1; j < ROWS; j++) { const k = state.n + j; if (k >= 0) { const t = state.tiles[k % state.tiles.length]; list.push({ k, lane: t.lane, twin: -1, y: 1 - j / ROWS, end: null, state: j < 0 ? 1 : 0, held: 0, note: t.note }); } } return list; }
  for (let k = Math.max(0, state.first - 12); k < state.tiles.length; k++) { const t = state.tiles[k], y = 1 - (t.at - now) / look; if (y < 0) break; const end = t.end ? 1 - (t.end - now) / look : null; if ((end ?? y) > 1.35) continue; list.push({ k, lane: t.lane, twin: t.twin, y, end, state: t.state, grade: t.grade, held: t.held, holding: state.holding === k, note: state.notes[t.i] }); }
  return list;
}
export const progress = (state) => (state.mode === 'endless' ? 1 - state.fuse / (state.fuseOf || 1) : clamp(state.at / state.seconds, 0, 1));

// Plays by itself, for tests, films and the start screen. skill 1: every tile in its middle; less: wider of the mark, and some left out.
export function bot(skill = 1) {
  const chance = (k, salt) => { let x = (k * 374761393 + salt * 668265263) >>> 0; x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0; return ((x ^ (x >>> 16)) >>> 0) / 4294967296; }; let next = 0, held = [], wait = 0.4;
  return (state) => {
    const events = []; if (state.time < STEP / 2) { next = 0; held = []; wait = 0.4; }
    if (state.mode === 'endless') { for (const one of held) events.push({ t: 'up', lane: one }); held = []; wait -= STEP; if (wait > 0 || state.done) return { events }; const t = state.tiles[state.n % state.tiles.length], wrong = chance(state.n, 7) < (1 - skill) * 0.05, lane = wrong ? (t.lane + 1) % LANES : t.lane; held = [lane]; wait = Math.min(0.5 - 0.3 * skill, 0.8 * patience(state.n + 1)); events.push({ t: 'down', lane }); return { events }; }
    held = held.filter((one) => { if (state.at + STEP < one.until) return true; events.push({ t: 'up', lane: one.lane }); return false; });
    while (next < state.tiles.length) {
      const t = state.tiles[next], off = (chance(next, 1) + chance(next, 2) + chance(next, 3) - 1.5) * 0.13 * (1 - skill) * 2 + lag(state); if (state.at + STEP < t.at + off) break;
      if (chance(next, 4) >= (1 - skill) * 0.3) for (const lane of [t.lane, t.twin]) if (lane >= 0) { events.push({ t: 'down', lane, at: t.at + off }); held.push({ lane, until: Math.max(t.end || 0, t.at + off + 0.05) }); } next++;
    }
    return { events };
  };
}

// Where the hand lies at each note: four frets under four fingers, a fifth with a stretch. The way through the whole song with the least going to and fro; an open string asks for nothing
export function handsOf(notes) {
  const MOST = 19, cost = (p, note) => [note.fret, ...(note.also || []).map((one) => one[1])].reduce((sum, f) => sum + (!f || (f >= p && f <= p + 3) ? 0 : f === p - 1 || f === p + 4 ? 1.4 : 4 + 3 * Math.min(Math.abs(f - p), Math.abs(f - p - 3))), 0);
  let best = Array.from({ length: MOST }, () => 0); const from = notes.map((note) => { const next = [], back = []; for (let p = 1; p <= MOST; p++) { let least = Infinity, way = 0; for (let q = 1; q <= MOST; q++) { const c = best[q - 1] + (p === q ? 0 : 1 + 0.3 * Math.abs(p - q)); if (c < least) { least = c; way = q; } } next.push(least + cost(p, note)); back.push(way); } best = next; return back; });
  const hands = []; let p = best.indexOf(Math.min(...best)) + 1; for (let k = notes.length - 1; k >= 0; k--) { hands[k] = p; p = from[k][p - 1]; } return hands;
}
