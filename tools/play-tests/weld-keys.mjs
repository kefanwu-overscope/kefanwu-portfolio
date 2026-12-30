// Somebody new to TIG Master who has only the keys, made of numbers: for the rules alone (weld-core.test.mjs) and for the real page and real keys (weld-browser.cjs, newkeys), so that both say the same.
//   late     s from seeing to doing, about: each time between 0.65 and 1.35 of it            forgets  share of the taps that do not come
//   way      'one': does one thing at a time, lets the arrow go to tap or to turn the current; 'two': taps and turns while the arrow is held; 'holds': never lets the arrow go
//   heeds    whether it does what the word says about the current                              press    s that W or S is held at a time
// person(s, word): s has t, ring { x, lit, coins }, torch { x, on }; word: 'wait', 'hot', 'cold' or anything else. Returns the keys that are down: { left, space, s, w }. Nothing in it is measured on people.
export const STEP = 1 / 60;
export function newcomer({ seed = 1, late = 0.35, way = 'one', heeds = true, forgets = 0.08, press = 0.25 } = {}) {
  let r = seed * 7919 + 13; const next = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) next();
  const lag = () => late * (0.65 + 0.7 * next()), past = []; let t = 0, wakes = 1 + 0.5 * next(), wait = lag(), left = false, space = 0, turn = 0, by = 0, tapped = -9, blind = 0;
  const seen = () => { let one = past[0]; for (const p of past) if (p.t <= t - wait) one = p; return one; };
  return (s, word) => {
    t += STEP; past.push({ t, word, lit: s.ring.lit, away: s.ring.x - s.torch.x, on: s.torch.on, coins: s.ring.coins }); if (past.length > 60) past.shift(); space = Math.max(0, space - STEP); turn = Math.max(0, turn - STEP);
    const down = () => ({ left: left && !(way === 'one' && (space > 0 || turn > 0)), space: space > 0, s: turn > 0 && by < 0, w: turn > 0 && by > 0 }); if (t < wakes) return down(); const o = seen();
    const tap = () => { tapped = t; wait = lag(); if (next() < forgets) { blind = t + 0.5; return; } space = 0.08; blind = t + (way === 'one' ? wait : 0.25); };
    if (!s.torch.on) { if (t - tapped > 1.2) { tap(); space = 0.08; } return down(); }
    if (way === 'holds') left = left || (o.on && !o.lit && o.word !== 'wait') || o.coins > 0; else if (t > blind) { if (o.away > 0.55) left = true; else if (o.away < 0.4) left = false; if (o.word === 'wait' && o.away < 1.2) left = false; }
    if (heeds && turn <= 0 && (way !== 'one' || space <= 0) && (o.word === 'hot' || o.word === 'cold')) { by = o.word === 'hot' ? -1 : 1; turn = press; if (way === 'one') return down(); }
    if (o.lit && t > blind && space <= 0 && t - tapped > 0.4) { if (way === 'one') left = false; tap(); } return down();
  };
}
// The word that weld.js shows (advise), for runs without a page.
export function teacher() {
  let told = '', stood = 9; return (s, best) => {
    stood += STEP; const slack = told && told === s.cue ? 0.08 : s.cue === 'hot' ? 0.1 : 0.13, right = (s.cue === 'hot' && s.torch.current <= best + slack) || (s.cue === 'cold' && s.torch.current >= best - slack), g = s.ring;
    let word = right ? (s.cue === 'hot' && s.pool.sag > 0.2 ? 'slow' : '') : s.cue; if (g.coins < 3 && ((s.cue === 'hot' && g.lit && s.pool.width < 5.7) || ['strike', 'wait', 'go', 'good', 'feed', 'slow'].includes(s.cue))) word = g.lit ? 'tap' : 'wait'; if (word === 'good') word = '';
    const bad = word && (['hole', 'touch'].includes(word) || s.pool.sag > 0.2); if (word === told || (stood < 0.7 && !bad && !(right && !word))) return told; stood = 0; return (told = word);
  };
}
// One run by the rules alone, with the hand of the page (weld-core.js, byKeys and greenOf).
export function run(core, person, { seed = 1 } = {}) {
  const s = core.create({ seed }), says = teacher(), hand = { x: core.RING_FROM, y: 0, current: core.DEFAULT_CURRENT, to: 0, rests: 0 }; let best = core.DEFAULT_CURRENT, arc = false, was = false, eaten = false, keys = false;
  while (!core.result(s) && s.tick < 200 * 60) { best = core.greenOf(best, s, STEP, keys); const k = person(s, says(s, best)); keys ||= k.left; if (k.space && !was && !arc) arc = eaten = true; if (!k.space) eaten = false; was = k.space;
    core.byKeys(hand, s, { along: k.left ? 1 : 0, turn: (k.w ? 1 : 0) - (k.s ? 1 : 0), best }); core.step(s, { x: hand.x, y: hand.y, current: Math.max(0.05, hand.current), arc, rod: k.space && !eaten }); }
  return core.result(s);
}
