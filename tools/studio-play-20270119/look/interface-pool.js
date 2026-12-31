// POOL SNIPER's states for a page without 3D: a game somewhere in its middle, made with the real rules (pool-core.js), told to the skin as pool.js tells it.
//   the frame's bench (interface.html?game=pool&state=...) takes `states` and `play`;  pool-interface.html takes STATES
import * as core from '../../../play/20270204/pool-core.js';
import { targets } from '../../../play/20270204/pool-rules.js';
import { tell } from '../../../play/20270204/pool-hud.js';

export const MODES = [['eight', '8-Ball', 'Solids or stripes'], ['nine', '9-Ball', 'Lowest ball first'], ['practice', 'Practice', 'Six set shots']].map(([value, label, note]) => ({ value, label, note, best: null })), LINE = 'Aim, pick where the tip meets the ball, shoot.';
function game({ mode = 'eight', rival = 'computer', turn = 0, own = 'solids', down = [], phase = 'aim', seed = 7, ...more } = {}) {
  const s = core.create({ seed, options: { mode, rival } }); for (const b of s.balls) if (down.includes(b.id)) b.mode = 6; s.phase = phase; s.turn = turn;
  if (mode !== 'practice') { s.breaking = s.inHand = s.kitchen = false; s.shot = 4; if (mode === 'eight' && own) { s.groups[0] = own; s.groups[1] = own === 'solids' ? 'stripes' : 'solids'; } s.may = targets(s, s.balls); } return Object.assign(s, more);
}
const small = () => innerWidth < 700, mid = () => (small() ? { s: { down: [1, 2, 4, 5, 6] }, now: { live: true, tip: [0, 0], power: 0.351 } } : { s: { down: [1, 5, 6, 7, 12] }, now: { live: true, tip: [-0.311, -0.007], power: 0.7, word: 'Left' } });
const over = (o, s) => game({ phase: 'over', ...s, over: { mode: 'eight', winner: 0, why: 'eight', line: core.WHY.eight, turns: [6, 5], shots: 9, seconds: 200, ...o } }), WON = { own: 'stripes', down: [8, 9, 10, 11, 12, 13, 14, 15, 5] };
const during = (make, now = {}, word = null, picture = 'aim') => ({ state: 'running', view: () => { const m = make ? { s: make, now: { live: true, power: 0.45, aim: 2.1, ...now } } : mid(); return [game(m.s), m.now]; }, word, picture }), done = (state, what = {}) => ({ state: 'done', what, view: () => [state(), {}], picture: 'result' });
const start = (mode, value = 'computer', best = null) => ({ state: 'start', what: { line: LINE, best, modes: MODES, mode, setting: mode === 'practice' ? null : value }, picture: 'start' });
const STATES = {
  loading: { state: 'loading', what: { share: 0.62 }, picture: 'start' }, start: start('eight'), 'start-nine-friend': start('nine', 'two'), 'start-practice': start('practice', '', 460), 'start-best': start('eight', 'computer', 2450), attract: { state: 'attract', what: { words: 'Autopilot playing' }, picture: 'aim' },
  aim: during(null), break: during({ own: null, breaking: true, may: [1, 2, 3, 8], phase: 'set' }, { power: 1 }, ['Drag to aim', {}]), open: during({ own: null, down: [] }, {}), eight: during({ down: [1, 2, 3, 4, 5, 6, 7, 9, 11] }, { word: 'Back spin', tip: [0, -0.3] }), slips: during({ down: [3, 9] }, { tip: [0.4, 0.47], word: 'Slips off', power: 1 }),
  computer: during({ turn: 1, down: [2, 9, 10] }, { live: false, tip: [0.1, 0.32], word: 'Top, right', power: 0.6 }, ['Computer plays', {}]), 'player-two': during({ rival: 'two', turn: 1, down: [2, 9, 10] }, { word: 'Back, right', tip: [0.2, -0.3] }, ['Player 2', {}]),
  rolls: during({ phase: 'roll', down: [2, 9] }, { live: false }), groups: during({ phase: 'next', down: [2] }, { live: false }, ['You: solids', { kind: 'good' }]), 'word-long': during({ phase: 'next', mode: 'nine', down: [1, 2] }, { live: false }, ['Two fouls. Third loses', { tone: 'miss' }]),
  'foul-scratch': during({ phase: 'next', down: [2, 9] }, { live: false }, ['Scratch', { tone: 'miss' }]), 'foul-wrong': during({ phase: 'next', down: [2, 9] }, { live: false }, ['Wrong ball first', { tone: 'miss' }]), 'foul-line': during({ phase: 'next', rival: 'two', turn: 1, down: [2, 9] }, { live: false }, ['Play over the line', { tone: 'miss' }]),
  place: during({ down: [2, 9], inHand: true }, { placing: true }, ['Place the cue ball', {}]), 'place-line': during({ down: [2, 9], inHand: true, kitchen: true, rival: 'two', turn: 1 }, { placing: true }, ['Player 2: place ball', {}]), nine: during({ mode: 'nine', down: [1, 2, 5], fouls: [1, 0] }, { word: 'Stun', tip: [0, -0.1] }), 'nine-computer': during({ mode: 'nine', turn: 1, down: [1, 2, 5], fouls: [0, 2] }, { live: false }),
  practice: during({ mode: 'practice', lesson: 2, tries: 1, made: [1, 0], score: 100, line: core.LESSONS[2].line }, {}, ['Roll on into the ring', {}]), 'practice-fixed': during({ mode: 'practice', lesson: 4, tries: 0, made: [1, 0, 2, 1], score: 360, line: core.LESSONS[4].line }, { fixed: true, tip: [0.3, 0], word: 'Right' }, ['Off the cushion, hit the ball', {}]),
  paused: { state: 'paused', view: mid2, picture: 'aim' }, 'paused-practice': { state: 'paused', view: () => [game({ mode: 'practice', lesson: 2, made: [1, 0], score: 100 }), {}], picture: 'aim' }, failed: { state: 'failed', what: { text: 'This one could not be loaded.' }, picture: 'start' },
  won: done(() => over({ score: 2450 }, WON), { score: 2450, first: true }), 'won-best': done(() => over({ score: 2450 }, WON), { score: 2450, before: 1900, fresh: true }), lost: done(() => over({ winner: 1, why: 'early', line: core.WHY.early }, { down: [8, 1, 3, 9, 10, 12, 15] })), 'player-wins': done(() => over({ winner: 1 }, { rival: 'two', turn: 1, down: [8, 1, 3, 9, 10, 11, 12, 13, 14, 15] })),
  'nine-won': done(() => over({ mode: 'nine', why: 'nine', line: core.WHY.nine, score: 1240 }, { mode: 'nine', down: [1, 2, 3, 4, 9] })), 'practice-done': done(() => game({ mode: 'practice', lesson: 5, phase: 'over', shot: 11, made: [1, 0, 2, 1, 3, 1], score: 390, over: { mode: 'practice', made: 5, of: 6, score: 390 } })),
};
function mid2() { const m = mid(); return [game(m.s), m.now]; }
export { STATES };

/* ---------- for the frame's bench ---------- */
const USUAL = { play: 'aim', pause: 'paused', result: 'won', best: 'won-best' };
export const states = Object.fromEntries([...Object.keys(USUAL), ...Object.keys(STATES)].map((name) => { const one = STATES[USUAL[name] || name], [s] = one.view?.() || []; return [name, { mode: s?.mode || one.what?.mode || 'eight', phase: one.state, picture: `pool-${one.picture}` }]; }));
export function fill(skin, name) { const one = STATES[USUAL[name] || name]; if (!one) return; if (one.view) skin.parts.show(tell(...one.view())); if (one.word) skin.flash(one.word[0], { seconds: 0, ...one.word[1] }); }
export function play(skin, name) { const one = STATES[USUAL[name] || name]; fill(skin, name); if (one?.state === 'done' || one?.state === 'paused') skin.screen(one.state, one.what || {}); } // (these two show the numbers of the game: once more, now that it has them)
