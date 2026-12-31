// The hand in the film of STRETCH GOAL (stretch-film.cjs): five samples pulled the way a person would: brisk at first, slower when it begins to tell, one pull too
// greedy. It only says what the hand wants (turn on to this angle, hold, bank); real mouse, keys and thumbs do it. Only here somebody knows where a sample ends.
import { PACE, STEP, MATERIALS } from '../../play/20270204/stretch-core.js';
import { voiceOf } from '../../play/20270204/stretch-sound.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// pace: [share of its life, pace, ...]; bank: at which share of its life it is banked (left out: never); hold: with the button in the middle; rest: s before the first turn
export const PLAN = Object.freeze({ seed: 351, rounds: Object.freeze([
  { pace: [0, 1.5, 0.5, 1.8, 0.8, 1.4, 1, 0.9], bank: 0.82, rest: 0.25 }, { pace: [0, 1.9, 0.6, 1.95, 0.85, 1.3, 1, 0.85], bank: 0.93, rest: 0.25 },
  { pace: [0, 1.7, 0.5, 1.9, 1, 1.95], rest: 0.25 }, { hold: true, bank: 0.80, rest: 0.25 }, { pace: [0, 1.6, 0.6, 1.5, 0.85, 1.2, 1, 0.85], bank: 0.92, rest: 0.35 }]) });
const table = (list, x) => { let i = 0; while (i < list.length - 4 && list[i + 2] < x) i += 2; return list[i + 1] + (list[i + 3] - list[i + 1]) * clamp((x - list[i]) / (list[i + 2] - list[i] || 1)); };

// called once a step of the rules: { turn: angle } or { hold } or { bank }, or { soon } before the first turn
export function player(plan = PLAN) {
  let round = -1, since = 0, pace = 0, angle = -0.6;
  return (state) => {
    if (state.round !== round) { round = state.round; since = 0; pace = 0; } const one = plan.rounds[round], s = state.sample; since += STEP;
    if (!one || !['ready', 'pull', 'tear'].includes(state.phase)) return {}; const life = Math.max(s.hidden.worst, s.stretch / s.hidden.limit); if (since < one.rest) return { soon: one.hold ? 'hub' : 'knob', angle };
    if (one.bank && life >= one.bank) return { bank: true }; if (one.hold) return { hold: true };
    const goal = table(one.pace, life) * (1 + 0.06 * Math.sin(7 * state.time)); pace += (goal - pace) * (1 - Math.exp(-STEP / 0.16)); angle += 2 * Math.PI * PACE * pace * STEP; return { turn: angle };
  };
}

const POINTER = '<svg width="26" height="34" viewBox="0 0 26 34" style="display:block"><path d="M2 2v23.5l5.6-5.2 3.7 8.9 4.6-1.9-3.7-8.7 7.9-.4z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>';
// In the page: steps the play one picture, draws where the hands are, moves what CSS moves, writes down every sound that is asked for.
export function makeFilm(p, { phone = false } = {}) {
  const film = { time: 0, heard: [], events: [] }, { audio } = p.context, born = new WeakMap(), wants = player();
  const note = (cue) => (name, options = {}) => { const { gain = 1, rate = 1, delay = 0 } = options; film.heard.push([name, { gain, rate, delay }]); return cue?.(name, options); }; audio.cue = note(audio.cue); audio.machine.cue = note(audio.machine.cue);
  const hands = (phone ? [0, 1] : [0]).map(() => { const el = document.createElement('div'); el.setAttribute('aria-hidden', 'true'); el.style.cssText = `position:fixed;left:0;top:0;z-index:2147483000;pointer-events:none;${phone ? 'width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;background:rgba(255,255,255,.28);border:2px solid rgba(255,255,255,.75);box-shadow:0 0 0 1px rgba(0,0,0,.35);opacity:0;box-sizing:border-box' : 'filter:drop-shadow(0 2px 3px rgba(0,0,0,.45))'}`; if (!phone) el.innerHTML = POINTER; document.body.append(el); return el; }); let before = ''; for (const one of document.getAnimations()) { const end = one.effect.getComputedTiming().endTime; if (Number.isFinite(end)) { one.finish(); born.set(one, { from: -1e6, at: 0 }); } } // (what had come in before the film has come in)
  // at: where each hand is and whether it is down
  film.next = (at) => {
    p.step(1 / 60); film.time += 1 / 60; const s = p.state;
    hands.forEach((el, i) => { const [x, y, down] = at[i] || [0, 0, 0]; if (at[i]) el.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)${phone && down ? ' scale(.9)' : ''}`; if (phone) el.style.opacity = down ? 1 : Math.max(0, Number(el.style.opacity) - 0.12); });
    for (const a of document.getAnimations()) { let t = born.get(a); if (!t) { t = { from: film.time, at: Math.min(16, a.currentTime || 0) }; born.set(a, t); a.pause(); } const now = t.at + 1000 * (film.time - t.from), end = a.effect.getComputedTiming().endTime; if (now >= end) a.finish(); else a.currentTime = now; }
    const heard = film.heard; film.heard = []; const running = p.phase === 'running'; let want = {}; if (running && !s.done) { want = wants(s); want = wants(s); } // (twice: two steps of the rules in a picture)
    const now = `${p.phase} ${s?.round} ${s?.phase}`; let event = null; if (now !== before) { before = now; event = `${now} ${s?.score}`; }
    return { cues: heard, voice: voiceOf(s, running, MATERIALS[s.rounds[s.round]].kind === 'film'), want, phase: p.phase, round: s.round, stage: s.phase, since: s.since, event };
  };
  return film;
}
