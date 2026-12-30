// KEEP YOUR COOL, what its three climates share. A in three modes, 100 beats a minute, 36 bars (86.4 s). One line of roots lies under all three, so any climate can turn into any other on any beat: only what stands above the roots changes.
// Our own, from the first note to the last. The one tune has five tones, E D G C A: a small step down, a leap up, and slowly home. It comes back every eight bars; halfway between
// stands a relative of it (its step a fourth wide, its leap almost an octave wide, all of it upside down, a climb), and each is answered: a climate lasts only seven to eleven seconds and must have a call of its own, but the same five tones every ten seconds were 56 times in ten minutes.
// Layers: `root` (the deep tones and a soft beater, the same samples for all three), the climate itself, and its drive, which comes with trouble.
import { fresh } from '../rooms-a.mjs';
const midi = (t) => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[t[0]] + (t[1] === '#') - (t[1] === 'b') + 12 * (+t.at(-1) + 1);
export default { key: 'jacket', moods: { desert: 'jacket-desert', blizzard: 'jacket-blizzard', volcano: 'jacket-volcano' }, first: 'desert', folder: '20270130/music', take: { base: { kbps: 40, mono: true }, mood: { kbps: 64 }, drive: { kbps: 48, mono: true } } };
export const sections = [['out', 8], ['down', 8], ['on', 8], ['turn', 8], ['home', 4]];
// two bars to a root: A A C G, D D F E, both once more, and four quick ones back to the beginning
const R = { out: 'A A A A C C G G', down: 'D D D D F F E E', on: 'A A A A C C G G', turn: 'D D D D F F E E', home: 'A G F E' };
export const over = (table, pick) => Object.fromEntries(Object.entries(R).map(([s, l]) => [s, l.split(' ').map((r, i) => (pick ? pick(table[r], i, s, r) : table[r])).join(' | ')]));
const DEEP = { A: ['A1:2.5! r:.5 A1:1', 'A1:1.5! r:.5 E2:.5 r A1:1'], C: ['C2:2.5! r:.5 C2:1', 'C2:1.5! r:.5 G1:.5 r C2:1'], G: ['G1:2.5! r:.5 G1:1', 'G1:1.5! r:.5 D2:.5 r G1:1'], D: ['D2:2.5! r:.5 D2:1', 'D2:1.5! r:.5 A1:.5 r D2:1'], F: ['F1:2.5! r:.5 F1:1', 'F1:1.5! r:.5 C2:.5 r F1:1'], E: ['E1:2.5! r:.5 E1:1', 'E1:1.5! r:.5 E1:.5 r E1:1'] };
const FELT = 'x.........5.....|x.......5.......|x.........5.....|x.....4...5.....', felt = fresh(Array(9).fill(FELT).join('|'), 'felt', { at: [3, 6, 7, 9, 11, 13, 14], v: '34' }).split('|');
export const root = {
  parts: [{ name: 'sub', layer: 'root', bus: 'bass', play: 'lowSine', with: { warm: 1.9, up: 0.006 }, feel: { strong: 0.82, uneven: 0 }, notes: { ...over(DEEP, (d, i) => d[i % 2]), won: 'F1:1.5! r:.5 G1:1.5! r:.5 | A1:4!', lost: 'F1:2! E1:2 | A1:4' }, mix: { loud: -23, eq: [['high', 32, 0.7]], duck: 5, mono: 300 } }],
  drums: { kickFelt: { out: felt.slice(0, 8).join('|'), down: felt.slice(8, 16).join('|'), on: felt.slice(16, 24).join('|'), turn: felt.slice(24, 32).join('|'), home: felt.slice(32, 36).join('|'), won: 'x.....x.x.....x.|X...............', lost: 'x...............|5...............' } },
};
// the tune, four bars to a turn, in octave 4: the call twice as long as the answer. The bars over G and E keep clear of the tone the three modes do not share
const CALL = 'E4:1.5! D4:.5 G4:2~ | C4:1.5! A3:2.5~', TUNE = { out: `${CALL} | r:.5 A3 C4 D4 E4:2~ | G4:1.5! E4:2.5~ | G4:1.5! D4:.5 A4:2~ | G4:1.5! E4:2.5~ | r:.5 C4 D4 A4! G4:2~ | D4:3.5~ r:.5`, down: `${CALL} | r:.5 A3 C4 D4 A4:2~ | G4:1.5! D4:2.5~ | E4:1.5! D4:.5 C5:2~ | A4:1.5! C4:2.5~ | E4:1.5! D4:.5 G4:2~ | A4:1.5! G4:.5 E4:2~`, on: `${CALL} | E4:.5! D4 r C5! A4:2~ | G4:1.5! E4:2.5~ | G4:1.5! A4:.5 D4:2~ | E4:1.5! G4:2.5~ | r:.5 G4 D4 A4! G4:2~ | A4:1.5! D4:2.5~`, turn: `${CALL} | A4:1.5! G4:.5 C5:2~ | A4:1.5! D4:2.5~ | r:.5 D4 E4 G4! C5:2~ | A4:1.5! E4:2.5~ | r:.5 E4 G4 A4! D5:2~ | A4:1.5! G4:.5 D4:2~`, home: 'E4:2.5!~ D4:1.5 | G4:3.5~ r:.5 | C4:2.5!~ A3:1.5 | r:2 D4:.5! E4 G4:1', won: 'E4:1! D4:.5 G4:1! D5:.5 G4:1 | A4:4!~', lost: 'C4:1.5! A3:.5 D4:1.5 G3:.5 | A3:4~' };
export const tune = (up = 0, change = (t) => t) => Object.fromEntries(Object.entries(TUNE).map(([s, t]) => [s, change(t.replace(/([A-G]#?)(\d)(?=[:!~ ]|$)/g, (_, n, o) => `${n}${+o + up}`), s)]));
// a bass line keeps a fourth away from the deep root under it, or goes an octave up: thirds down there are mud
export const clear = (cell, r) => { const m = midi(DEEP[r][0].slice(0, 2)); return cell.replace(/([A-G][#b]?)(\d)(?=[:!~\/' ]|$)/g, (_, n, o) => { let k = midi(n + o), up = 0; while (k + 12 * up !== m && Math.abs(k + 12 * up - m) < 5) up++; return `${n}${+o + up}`; }); };
// drums that never play a bar twice, all through the round
export const all = (table, seed, how) => { const keys = Object.keys(table), text = fresh(keys.map((k) => table[k]).join('|'), seed, how).split('|'); let at = 0; return Object.fromEntries(keys.map((k) => { const n = table[k].split('|').length; at += n; return [k, text.slice(at - n, at).join('|')]; })); };
export const rounds = (cell, order = { out: 8, down: 8, on: 8, turn: 8, home: 4 }) => { const c = cell.split('|'); let k = 0; return Object.fromEntries(Object.entries(order).map(([s, n]) => [s, [...Array(n)].map(() => c[k++ % c.length]).join('|')])); };
export const common = { keyOf: 'A in three modes', beat: 28800, join: 5, kin: 'jacket', loud: { root: -25, base: -19, full: -16 }, sections, rule: 'The base always; one climate at a time, changing on a beat; its drive with the distance of the body from comfort.' };
export const rootMix = { back: 0.1, drums: { tape: 1 }, master: { glue: { threshold: -17, ratio: 1.6, attack: 0.025, release: 0.2 }, tape: 0.8, ceiling: -9, clip: 1 } };
export const rootDrums = { kickFelt: { gain: -9, trim: 0, send: {}, loose: 1.5 } };
export const ends = (won, lost) => ({ won: { bars: 2, chords: won, tail: 1.4, fade: 1.8 }, lost: { bars: 2, chords: lost, tail: 1.2, fade: 2, gain: -1 } });
