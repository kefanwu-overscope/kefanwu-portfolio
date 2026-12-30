// Pool Sniper: the rules of 8-Ball and 9-Ball. No THREE, no DOM, no clock, no Math.random; nothing here moves a ball.
// The book: World Pool-Billiard Association, Rules of Play, effective 2025-09-15 (numbers in brackets below). What is left out or simplified is
// listed in tools/studio-play-20270119/pool.md. `targets` says which balls may be touched first, `referee` what a finished shot means.
import { inPlay } from './pool-physics.js';

export const RAILS = 4; // so many object balls have to reach a cushion on a break that sinks nothing [4.3 d, 5.3 b]
export const FOULS = 3; // in a row lose a rack of 9-Ball [3.13, 5.8]
export const kind = (id) => (id === 0 ? 'cue' : id === 8 ? 'eight' : id < 8 ? 'solids' : 'stripes');
export const against = (group) => (group === 'solids' ? 'stripes' : 'solids');
export const left = (balls, group) => balls.reduce((n, b) => n + (b.id && inPlay(b) && kind(b.id) === group ? 1 : 0), 0);

// The balls that the one at the table may touch first. game: { mode, turn, groups, breaking }.
export function targets(game, balls) {
  const on = balls.filter((b) => b.id && inPlay(b)).map((b) => b.id); if (!on.length) return [];
  if (game.mode === 'nine') return [Math.min(...on)]; // the lowest number on the table [5.7]
  if (game.breaking) return on; // [4.3 b]
  const own = game.groups[game.turn]; if (own) { const mine = on.filter((id) => kind(id) === own); return mine.length ? mine : on.filter((id) => id === 8); }
  const cleared = !left(balls, 'solids') || !left(balls, 'stripes'); return on.filter((id) => id !== 8 || cleared); // an open table: any but the 8, unless a whole group is gone already [4.4]
}

// What went wrong, or null. facts: see `facts` in pool-shots.js. may: the targets as they were before the shot. In the order in which a player would name them.
export function foulOf(game, facts, may) {
  if (facts.scratch) return 'scratch'; // [3.1], down a pocket or off the table
  if (facts.hit < 0) return 'none'; // [3.3]
  if (!may.includes(facts.hit)) return 'wrong'; // [3.2]
  if (game.kitchen && !facts.crossed) return 'line'; // the cue ball in hand behind the head string has to come over it first [3.11]
  if (facts.off.length) return 'off'; // [3.5]
  if (game.breaking) return game.mode === 'nine' && !facts.potted.length && facts.railed.length < RAILS ? 'soft' : null; // [5.3 b]
  return facts.potted.length || facts.after ? null : 'rail'; // something has to go in or reach a cushion after the touch [3.3]
}

// { foul, over: null | { winner, why }, keep: the same player goes on, spot: balls that come back, groups: new groups or null, hand: null | 'table' | 'line', soft }
export function referee(game, balls, facts, may) {
  const me = game.turn, foul = foulOf(game, facts, may), out = { foul, over: null, keep: false, spot: [], groups: null, hand: foul ? 'table' : null, soft: false }, gone = (id) => facts.potted.includes(id) || facts.off.includes(id);
  const won = (why) => { out.over = { winner: me, why }; }, lost = (why) => { out.over = { winner: 1 - me, why }; };
  if (game.mode === 'nine') {
    if (facts.potted.includes(9) && !foul) { won('nine'); return out; } // at any time, off another ball or on the break too [5.5]
    if (gone(9)) out.spot.push(9); // [5.6]
    if (foul && game.fouls[me] + 1 >= FOULS) { lost('fouls'); return out; }
    out.keep = !foul && facts.potted.length > 0; return out;
  }
  if (game.breaking) { // [4.3]
    if (gone(8)) out.spot.push(8); if (foul) out.hand = 'line';
    out.keep = !foul && facts.potted.length > 0; out.soft = !foul && !facts.potted.length && facts.railed.length < RAILS; return out;
  }
  if (gone(8)) { // [4.8]
    if (facts.off.includes(8)) lost('off'); else if (!may.includes(8) || (!foul && facts.hit !== 8)) lost('early'); else if (foul) lost('foul'); else won('eight');
    return out;
  }
  let own = game.groups[me]; if (!own && !foul && facts.potted.length) { own = kind(facts.potted[0]); out.groups = me === 0 ? [own, against(own)] : [against(own), own]; } // the first ball down decides [4.4, without calling]
  out.keep = !foul && facts.potted.some((id) => kind(id) === own); return out; // [4.5]
}
