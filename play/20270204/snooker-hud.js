// POOL SNIPER, snooker: what this game adds to the machine's interface (pool-hud.js, version B): the score line, the buttons after a foul, the six colours, Skip.
// The dials, the pause and the result are the pool game's own. Everything is drawn here, nothing is decided: tell() reads the state of snooker-core.js, the scene (snooker-game.js) does what the buttons ask.
import { spinOf } from './pool-hud.js';
import { CUE, isColour, left, nameOf, onWord, RIVAL_NAME, short, gameOf } from './snooker-core.js';

const SHEET = new URL('./snooker-hud.css', import.meta.url).href; let sheet = null;
export const loadSheet = () => (sheet ||= new Promise((yes) => { const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = SHEET; link.onload = () => yes(); link.onerror = () => { sheet = null; link.remove(); yes(); }; document.head.append(link); }));
export const PLACE = Object.freeze(['World Championship final', 'The Crucible']); // where it is played: plain words, once, under the machine's name
const INK = Object.freeze({ 0: '#f4f5f2', 16: '#ffc51d', 17: '#0f8a4b', 18: '#8a4a1f', 19: '#1f6be0', 20: '#f58aa8', 21: '#15181c' }), RED = '#d8201c', SIX = [16, 17, 18, 19, 20, 21];
const inkOf = (id) => INK[id] || RED;

/* ---------- what stands on the screen, from the state: plain data, no DOM ---------- */
// now: what only the scene knows: tip, power, aim (the dials, as in pool-hud.js), placing, live, unclear (the aim meets no colour), note (a sentence that matters now)
export function tell(s, now = {}) {
  const { tip = s.tip, power = s.power, aim = s.aim, placing = false, live = false, unclear = true, note = '', cover = null, skip = false } = now, ready = s.phase === 'set' || s.phase === 'aim', mine = s.turn === 0;
  const hit = s.free ? 'Any ball' : onWord(s.on), rest = !s.over && s.undo && (s.phase === 'roll' || s.phase === 'next') ? left({ ...s, on: s.undo.on, balls: s.undo.balls }) : left(s), /* (while the balls run it stands as before the shot: a red that has just gone in is not yet counted with its colour) */ view = { game: 'Snooker', who: '', fields: [], rows: [], marks: null, next: 0, tip, power, aim, word: spinOf(tip), fixed: false, slips: Math.hypot(...tip) > CUE.miscue + 0.004, cover, over: null };
  view.score = { points: s.points.slice(), at: s.over ? -1 : s.turn, hit, ball: s.free ? 'any' : s.on === 'colour' ? 'six' : s.on === 'red' ? 1 : s.on, left: rest, run: s.break };
  view.low = s.over ? 'none' : !mine ? 'foe' : ready ? (placing ? 'place' : 'aim') : s.phase === 'pull' || s.phase === 'stroke' ? 'aim' : 'none'; view.live = live && ready;
  view.note = s.over ? '' : s.phase === 'next' && s.note?.why ? s.note.why : ready && mine ? note : ''; view.ask = mine && ready && s.ask && unclear; view.offer = mine && ready && s.offer ? { back: !!s.offer.back } : null; view.skip = !s.over && !s.skip && (!mine || skip); // (his whole visit at any time; of one's own shot what still rolls slowly)
  view.label = `You ${s.points[0]}, ${RIVAL_NAME} ${s.points[1]}. ${s.over ? '' : `${mine ? 'Your' : 'His'} turn. To hit: ${hit}. Break ${s.break}. ${rest} points left on the table.`}`;
  view.concede = mine && !s.over && short(gameOf(s), s.balls, 0) > 0; view.facts = [['Points', `${s.points[0]} : ${s.points[1]}`], ['Left', rest], ['Best break', s.high[0]]];
  if (s.over) { const { winner, why, high, maximum, century, points } = s.over, won = winner === 0; view.over = { word: won ? 'You win' : 'Frame lost', line: maximum ? 'The maximum break' : century ? 'With a century' : why === 'black' ? 'The last black is down' : why === 'foul' ? 'Foul on the last black' : won ? 'He concedes' : 'Conceded', facts: [['You', points[0]], [RIVAL_NAME, points[1]], ['Best break', high[0]]], more: s.level === 'final' ? 'Easier again' : won ? 'Harder' : null }; }
  return view;
}

/* ---------- its parts, drawn with the interface's own means ---------- */
export function makeGame(kit) {
  const { el, key, part, put, tween, shift, write, figures, hands, calm } = kit, desk = () => kit.size === 'desk', tall = () => kit.size === 'tall';
  const pip = (cls = '') => el('i', `pip${cls}`, '', { 'aria-hidden': 'true' }), dye = (e, ball) => { e.dataset.of = ball === 'six' || ball === 'any' ? ball : 'one'; e.style.setProperty('--ball', typeof ball === 'number' ? inkOf(ball) : 'none'); };
  const press = (label, cls, run, keyed) => { const b = el('button', cls, [el('span', '', label), keyed && desk() ? key(keyed) : null], { type: 'button' }); b.addEventListener('click', run); return b; };
  return {
    record: 'Best break ', cloth: '#0a3520', dye: (id) => ({ color: inkOf(id) }),
    start: () => el('div', 'place', PLACE.map((words) => el('span', 'fig', words))),
    running(my) {
      const tl = my.top.parentElement, side = (name) => { const points = el('span', 'fig points'), e = el('div', 'side', [el('b', '', name), points]); return { e, points }; }, field = (name) => { const v = el('span', 'fig'), e = el('div', 'col', [el('b', '', name), v]); return { e, v }; };
      const m = my.snooker = { you: side('You'), him: side(RIVAL_NAME), hit: field('Hit'), left: field('Left'), run: field('Break'), seen: [0, 0] }; m.pip = pip(); m.word = el('span'); m.hit.v.append(m.pip, m.word); m.fields = el('div', 'fields', [m.hit.e, m.left.e, m.run.e]);
      const line = el('div', 'top lean line', [m.you.e, m.him.e, el('span', 'bar'), m.fields]); my.top.replaceWith(line); my.top = line; my.line = { goal: 1, k: 1, dir: [0, 0] }; my.racks.remove(); tl.classList.add('scores');
      m.offer = part('offer', [el('b', '', 'After his foul you may'), el('div', 'row', [press('Let him play again', 'plain', () => hands.again(), 'B'), m.back = press('Put the balls back', 'plain', () => hands.back(), 'R')])], [0, 1], { role: 'group', 'aria-label': 'After his foul' });
      m.six = part('six', [el('b', '', 'Which colour?'), el('div', 'row', SIX.map((id) => { const b = press('', 'dye', () => hands.name(id)); b.setAttribute('aria-label', nameOf(id)); dye(b, id); b.append(desk() ? el('small', '', String(id - 14), { 'aria-hidden': 'true' }) : ''); return b; }))], [0, 1], { role: 'group', 'aria-label': 'Which colour?' });
      for (const p of [m.offer, m.six]) { p.goal = p.k = 0; put(p); }
    },
    paint(my, v, whole) {
      const m = my.snooker, s = v.score; if (!m || !s) return; const now = JSON.stringify([s, v.offer, v.ask]); if (!whole && now === m.now) return; const was = whole ? null : m.was; m.now = now; m.was = s;
      [m.you, m.him].forEach((one, i) => { one.e.toggleAttribute('data-now', s.at === i); const from = was ? was.points[i] : s.points[i]; if (was && from !== s.points[i] && !calm()) { const to = s.points[i]; tween(420, (k) => write(one.points, figures(from + (to - from) * k))); } else if (!was || from !== s.points[i]) write(one.points, s.points[i]); });
      dye(m.pip, s.ball); write(m.word, s.hit); write(m.left.v, s.left); for (const f of [m.hit, m.left]) f.e.style.display = s.at < 0 ? 'none' : ''; // (the frame is over: nothing more to hit)
      const run = s.run > 0; m.run.e.toggleAttribute('data-off', !run); if (run && write(m.run.v, s.run) && was) tween(300, (k) => shift(m.run.v, 0, 10, k)); else if (!run && !was) write(m.run.v, 0);
      const goal = (p, on) => { on = on ? 1 : 0; if (p.goal !== on) { p.goal = on; p.wait = 0; if (kit.still) p.k = on; put(p); } }; goal(m.offer, !!v.offer && !v.ask && v.low !== 'place'); goal(m.six, v.ask); if (v.offer) m.back.hidden = !v.offer.back;
    },
    more: (my) => !!my.snooker && (my.snooker.offer.goal || my.snooker.six.goal),
    // where the table may stand while he plays, or while the balls roll: everything under the score line
    free(low, at, size) { if (low !== 'foe') return null; return size === 'desk' ? at(0, 130, 0, 10) : size === 'tall' ? at(0, 190, 0, 96) : at(20, 70, 20, 10); },
  };
}
export { inkOf, isColour };
