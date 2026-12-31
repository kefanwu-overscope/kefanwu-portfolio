// Somebody at a computer keyboard in TIG Master: the players of weld-core.js, who know only what the puddle looks like and that a moment late, with ten fingers in place of a free hand. What such a player
// wants (the torch there, the current so, a dab now) becomes keys that go down and up: Left and Right, Up and Down, W and S, Space. Used by weld-core.test.mjs, and with real key events by weld-browser.cjs.
import { player, bot, byKeys, keyHand, KEYS } from '../../play/20270204/weld-core.js';

// fingers(profile or skill)(state, hand) gives { left, right, up, down, w, s, space, enter, x, y }: what is held now. hand: where the torch is held and how the dial stands.
export function fingers(who) {
  const mind = typeof who === 'number' ? bot(who) : player(who); let held = {}, turn = 0, wait = 0, space = 0, again = 0;
  return (s, hand) => {
    const want = mind(s), out = {}, v = (hand.x - (held.x ?? hand.x)) * 60, off = want.x - hand.x - 0.4 * (Math.abs(v) < 20 ? v : 0), side = want.y - hand.y, more = want.current - hand.current;
    out.left = held.left ? off > -0.15 : off > 0.1; out.right = !out.left && off < -1.5; // (the way on is to the left; it feels how far the torch runs on by itself)
    out.up = side > (held.up ? 0.05 : 0.35); out.down = side < (held.down ? -0.05 : -0.35);
    if (turn > 0) turn--; else if (wait > 0) wait--; else if (Math.abs(more) > 0.7 * KEYS.tooth) { turn = Math.abs(more) > 4 * KEYS.tooth ? Math.round(60 * (KEYS.hold + (Math.abs(more) - KEYS.tooth) / KEYS.run)) : 4; wait = 4; held.way = Math.sign(more); }
    out.w = turn > 0 && held.way > 0; out.s = turn > 0 && held.way < 0;
    if (space > 0) space--; const dab = want.rod && !held.dab; if (again > 0) again--; held.dab = want.rod;
    if (dab && s.torch.on) space = 4; else if (want.arc && !s.torch.on && !again && (s.phase === 'ready' || (s.phase === 'done' && s.scrap))) { space = 4; again = 30; held.strikes = true; } if (!space) held.strikes = false; // (strikes, or asks for a new scrap; if nothing comes of it, again after half a second)
    out.space = space > 0; out.strikes = held.strikes; out.enter = !!want.next; out.arc = want.arc; out.want = want; out.x = hand.x; held = { ...held, ...out }; return out;
  };
}
// The same without a browser: the keys move the hand through the game's own rule for keys.
export function onKeys(core, who, { seed = 1, piece = 'corner', most = 240 } = {}) {
  const s = core.create({ seed, options: { piece } }), press = fingers(who), hand = { x: 2, y: 0, current: s.torch.current }, k = keyHand(); let run = '', n = 0, was = {};
  while (!s.end && n++ < most * 60) {
    const now = `${s.scrap}${s.scraps}`; if (now !== run) { run = now; hand.x = 2; hand.y = 0; Object.assign(k, keyHand()); }
    const f = press(s, hand); byKeys(hand, k, { along: (f.left ? 1 : 0) - (f.right ? 1 : 0), across: (f.up ? 1 : 0) - (f.down ? 1 : 0), turn: (f.w ? 1 : 0) - (f.s ? 1 : 0) });
    core.step(s, { x: hand.x, y: hand.y, current: hand.current, arc: f.arc, rod: f.space && !f.strikes && s.torch.on, next: f.enter && !was.enter }); was = f;
  }
  return s;
}
