// HOT SEAT. A sheet metal shop with the radio on: E dorian, 120 beats a minute, 30 bars (60 s, exactly 2,500 MP3 frames). A bass played with two fingers, short chords beside the beat, and the tune on bars of metal.
// Our own, from the first note to the last. The tune is a climb and a step back (E G B, A), always from the "and"; it leaves the second half of the bar free, where the press comes down. Two chords go to and fro (Em7, A9) until the third part, which climbs.
import { rows, hand, fresh } from '../rooms-a.mjs';
const T = { Em: ['E1', 'G1', 'A1', 'B1', 'D2'], A: ['A1', 'C#2', 'E2', 'G2', 'E2'], C: ['C2', 'E2', 'G1', 'B1', 'G1'], Bm: ['B1', 'D2', 'E2', 'F#2', 'A1'], G: ['G1', 'B1', 'D2', 'E2', 'D2'], D: ['D2', 'F#1', 'A1', 'B1', 'A1'], Am: ['A1', 'C2', 'D2', 'E2', 'G2'] };
const WALK = { a: ([r, x, y, z, w]) => `${r}:.75! r:.25 ${r}:.5 r:.5 ${x}:.5 ${y}:.5 r:.25 ${z}:.25, ${w}:.5`, b: ([r, x, y, z, w]) => `${r}:.75! r:.25 ${w}:.5' r:.25 ${r}:.25, r:.5 ${z}:.5 ${y}:.5 ${x}:.5`, c: ([r, , y, z, w]) => `${r}:1.5! ${r}:.5' r:.5 ${z}:.5 ${w}:.5 ${y}:.5`, d: ([r, x, , z, w]) => `${r}:.5! r:.25 ${r}:.25 r:.5 ${w}:.5 r:.5 ${r}:.25 r:.25 ${x}:.5 ${z}:.5`, h: ([r, , , z]) => `${r}:2.5! r:.5 ${z}:.5, r:.5` };
const bass = (chords, how) => chords.split(' ').map((k, i) => WALK[how[i]](T[k])).join(' | ');
const V = { Em: '[G3 B3 D4]', A: '[G3 B3 C#4]', C: '[G3 B3 E4]', Bm: '[F#3 A3 D4]', G: '[G3 B3 D4]', D: '[F#3 A3 D4]', Am: '[G3 C4 E4]' }, CHOP = [(p) => `r:.5 ${p}:.5'! r:1 ${p}:.5' r:.75 ${p}:.25' r:.5`, (p) => `r:.75 ${p}:.25' r:.5 ${p}:.5'! r:1 ${p}:.5' r:.5`, (p) => `${p}:1.5'! r:1 ${p}:.5' r:1`, (p) => `r:.5 ${p}:.5'! r:.25 ${p}:.25' r:1 ${p}:.5'! r:1`];
const chop = (chords, how) => chords.split(' ').map((k, i) => CHOP[+how[i]](V[k])).join(' | ');
// the dead strings of the guitar, sixteen to a bar: x the low one, y the middle, z the one that rings
const G = { Em: ['E3', 'G3', 'D4'], A: ['E3', 'G3', 'C#4'], C: ['E3', 'G3', 'B3'], Bm: ['F#3', 'A3', 'D4'], G: ['D3', 'G3', 'B3'], D: ['D3', 'F#3', 'A3'], Am: ['E3', 'G3', 'C4'] }, SCRATCH = { a: 'xx-x--yx-x-y-zx-', b: 'x-xx-y-x--xy-z-x', c: 'xx-x--y-xx-x-yz-', d: 'x-x--xy--x-x-zyx', z: '----------------' };
const scratch = (chords, how) => chords.split(' ').map((k, i) => [...SCRATCH[how[i]]].map((c, j) => (c === '-' ? 'r:.25' : `${G[k]['xyz'.indexOf(c)]}:.25${c === 'z' ? "'" : 'm'}${j % 4 === 3 ? ',' : ''}`)).join(' ')).join(' | ');
const CH = { call: 'Em A Em A Em A C Bm', turn: 'G D Em Em G D C Bm', lift: 'C D Em Em C D Am Bm', low: 'Em Em A A C Bm' };
const K = { a: 'x.....x...x.....', b: 'x..5......x..5..', c: 'x.....x.x.....5.', d: 'x..x....x.x...5.', e: 'x...............', f: 'x.........6..5..' }, S = { a: '....8.......8...', b: '....8.......8..4', c: '....8..4....9...', d: '....8.......8.68', e: '....8..5.7.78.89', z: '................' };
const H = { a: '6.4.6.4.6.4.6.4.', b: '6.4.6.446.4.6.4.', c: '6.4.6.4.6.446.4.', d: '6.436.4.6.4.6.44', n: '..5...5...5...5.' }, hats = (l, seed) => hand(rows(H, l), seed), O = { a: '..............6.', b: '......6.........', c: '..........6.....', z: '................' }, C = { a: '....6.......7...', b: '....7.......7..4', z: '................' }, N = { a: '.......3.4.....3', b: '..3....4.3......', c: '.......4.3.4....', d: '.3.......4....43', z: '................' };
const all = (table, seed, how) => { const keys = Object.keys(table), text = fresh(keys.map((k) => table[k]).join('|'), seed, how).split('|'); let at = 0; return Object.fromEntries(keys.map((k) => { const n = table[k].split('|').length; at += n; return [k, text.slice(at - n, at).join('|')]; })); };
export default {
  key: 'seat', name: 'Press Time', keyOf: 'E dorian', beat: 24000, swing: 0.14, join: 4, kit: 'machine', tunes: ['bars', 'horns'], loud: { base: -19, full: -16 }, folder: '20270204/music', take: { base: { kbps: 80 }, drive: { kbps: 64 } },
  rule: 'Base always; drive while the hand is right: the torch on its line, the bends one after another, the clock short.',
  sections: [['call', 8], ['turn', 8], ['lift', 8], ['low', 6]],
  chords: { call: 'Em7 | A9 | Em7 | A9 | Em7 | A9 | Cmaj7 | Bm7', turn: 'G6 | D | Em7 | Em7 | G6 | D | Cmaj7 | Bm7', lift: 'Cmaj7 | D | Em7 | Em7 | Cmaj7 | D | Am7 | Bm7', low: 'Em7 | Em7 | A9 | A9 | Cmaj7 | Bm7' },
  parts: [
    { name: 'bass', layer: 'base', bus: 'bass', play: 'twoFingers', with: { growl: 5, blend: 0.55, bottom: 7, seed: 11 }, feel: { strong: 0.76, uneven: 0.07, range: 0.17, loose: 2, lean: 3 }, notes: { call: bass(CH.call, 'abadabcd'), turn: bass(CH.turn, 'cbadcbad'), lift: bass(CH.lift, 'dbadabcd'), low: bass(CH.low, 'hahbcd'), won: 'C2:.5! r C2 E2 D2:.5! r A1 B1 | G1:3! r:1', lost: 'A1:1.5! C2:.5 B1:1.5 A1:.5 | E1:3.5! r:.5' },
      mix: { loud: -20.5, eq: [['shelf-low', 62, 0.7, 2], ['peak', 300, 0.8, -2.5], ['peak', 800, 0.8, 3]], press: { threshold: -18, ratio: 3, attack: 0.012, release: 0.14 }, duck: 3, mono: 200, send: { room: -24 } } },
    { name: 'chords', layer: 'base', play: 'epiano', feel: { strong: 0.62, range: 0.16, loose: 5, lean: 4, uneven: 0.07 }, notes: { call: chop(CH.call, '01031023'), turn: chop(CH.turn, '20132013'), lift: chop(CH.lift, '31023102'), low: chop(CH.low, '202021'), won: `${V.C}:1.5! ${V.C}:.5' ${V.D}:1.5! ${V.D}:.5' | ${V.G}:4`, lost: `${V.Am}:2 ${V.Bm} | ${V.Em}:4` },
      mix: { loud: -24.5, pan: -0.28, eq: [['high', 150], ['peak', 420, 0.8, -3], ['shelf-high', 2400, 0.7, 3]], press: { threshold: -20, ratio: 2, attack: 0.02, release: 0.15 }, send: { room: -14, plate: -19 } } },
    { name: 'bars', layer: 'base', play: 'metalBars', with: { hard: 0.8, long: 0.7, beat: 0.6 }, feel: { strong: 0.7, range: 0.17, loose: 4, uneven: 0.06 }, notes: {
      call: 'r:.5 E4:.5 G4 B4:1! A4:.5 r:1 | r:.5 C#5:1! B4:.5 A4:1.5 r:.5 | r:.5 E4:.5 G4 B4:1! D5:.5 r:1 | r:.5 E5:1! C#5:.5 B4:1 A4:.5 r | r:.5 E4:.5 G4 B4:1! E5:.5 r:1 | r:.5 C#5:1! E5:.5 B4:1.5 r:.5 | r:.5 G4:.5 B4 E5:1! D5:.5 B4:1 | r:.5 A4:1! F#4:.5 D4:1 r',
      turn: 'B4:1.5! A4:.5 G4:1 r | A4:1.5! F#4:.5 D4:1 r | G4:1.5! A4:.5 B4:1.5 r:.5 | r:4 | D5:1.5! B4:.5 G4:1 r | A4:1.5! D5:.5 F#4:1 r | E5:1.5! D5:.5 B4:1 G4 | A4:2 r',
      lift: 'r:.5 E5:1! D5:.5 B4:1 G4 | r:.5 F#5:1! E5:.5 D5:1 A4 | r:.5 G5:1! F#5:.5 E5:1 B4 | r:4 | r:.5 E5:1! G5:.5 E5:1 D5 | r:.5 F#5:1! A5:.5 F#5:1 D5 | r:.5 E5:1! C5:.5 A4:1 C5 | r:.5 D5:1! B4:.5 F#4:2',
      low: 'r:4 | r:2 E4:.5 G4 B4:1 | r:4 | r:2 E4:.5 G4 C#5:1 | r:.5 B4:1 G4:.5 E4:2 | r:.5 A4:1 F#4:.5 D4:2', won: 'r:.5 E5:.5! D5 B4 F#5:1! A5 | G5:3! r:1', lost: 'r:.5 E5:1 C5:.5 D5:1 B4 | G4:3 r:1' },
      mix: { loud: -23, pan: 0.18, eq: [['high', 240], ['peak', 2600, 0.8, -2], ['low', 8500, 0.7]], send: { room: -12, plate: -15, echo: -20 } } },
    // ---- drive: the hand is right. Dead strings, three horns that answer, an organ under them
    { name: 'scratch', layer: 'drive', play: 'oneGuitar', with: { seed: 71, play: { pickup: 1, tone: 0.75, pick: 0.12, near: 1, palm: 0.42 }, amp: { gain: 1.7, tight: 120, bite: 1.1, second: 1, body: -2, cabinet: 'open', top: 5200 } }, feel: { strong: 0.66, range: 0.18, lean: 3, loose: 3, uneven: 0.1 }, notes: { call: scratch(CH.call, 'abacabdz'), turn: scratch(CH.turn, 'cabdcadz'), lift: scratch(CH.lift, 'dcabdcaz'), low: scratch(CH.low, 'zazbcd') },
      mix: { loud: -26, pan: 0.45, eq: [['high', 170], ['peak', 600, 0.8, -3], ['peak', 2100, 0.8, 4]], send: { room: -13 } } },
    { name: 'horns', layer: 'drive', play: 'horns', with: { players: 3, bright: 1, wide: 0.75, blare: 1.2, late: 0.012, metal: 0.45, away: 0.06, up: 0.014 }, feel: { strong: 0.72, range: 0.18, loose: 4, uneven: 0.05 }, notes: {
      call: "r:4 | r:2.5 [A3 C#4 G4]:.5'! r [A3 C#4 G4]:.5' | r:4 | r:2.5 [A3 E4 G4]:.5'! r [A3 C#4 E4]:.5' | r:4 | r:2.5 [A3 C#4 G4]:.5'! r [A3 E4 G4]:.5' | [G3 B3 E4]:2 r:2 | r:2 [F#3 A3 D4]:.5' [F#3 A3 D4]:.5' [A3 D4 F#4]:1'!",
      turn: "r:3 [B3 D4 G4]:.5'! [B3 D4 G4]:.5' | r:3 [A3 D4 F#4]:.5'! [A3 D4 F#4]:.5' | r:4 | r:.5 B4:.5! A4 G4 B4:1! A4:.5 G4 | r:3 [B3 D4 G4]:.5'! [B3 D4 G4]:.5' | r:3 [A3 D4 F#4]:.5'! [A3 D4 A4]:.5' | [G3 B3 E4]:3 r:1 | r:2 [F#3 A3 D4]:.5'! r [A3 D4 F#4]:1'",
      lift: "[G3 B3 E4]:1.5! r:2 [G3 B3 E4]:.5' | [A3 D4 F#4]:1.5! r:2 [A3 D4 F#4]:.5' | [B3 E4 G4]:2.5! r:1.5 | r:.5 B4:.5! D5 E5 D5:1! B4:.5 G4 | [G3 B3 E4]:1.5! r:2 [G3 B3 E4]:.5' | [A3 D4 F#4]:1.5! r:2 [A3 D4 F#4]:.5' | [G3 C4 E4]:3 r:1 | [F#3 A3 D4]:2 [A3 D4 F#4]:2!",
      low: "r:4 | r | r | r:2.5 [A3 C#4 G4]:.5' r:1 | r:4 | r:2 [F#3 A3 D4]:.5' r [A3 D4 F#4]:1'!", won: "[G3 C4 E4]:.5'! r [G3 C4 E4]:.5' r [A3 D4 F#4]:1.5! r:.5 | [B3 D4 G4]:3.5! r:.5", lost: '[G3 C4 E4]:2 [F#3 B3 D4] | [E3 G3 B3]:3.5 r:.5' },
      mix: { loud: -23.5, pan: -0.2, eq: [['high', 160], ['peak', 700, 0.8, -3], ['low', 9000, 0.7]], press: { threshold: -18, ratio: 2, attack: 0.02, release: 0.15 }, send: { room: -12, plate: -14 } } },
    { name: 'organ', layer: 'drive', play: 'organ', with: { bars: [6, 3, 8, 4, 0, 1, 0, 0, 0], click: 0.05, up: 0.05 }, feel: { strong: 0.6, loose: 4 }, notes: { turn: '[B3 D4]:4 | [A3 D4] | [B3 D4] | [B3 E4] | [B3 D4] | [A3 D4] | [B3 E4] | [A3 D4]', lift: '[B3 E4]:4 | [A3 D4] | [B3 D4] | [B3 E4] | [B3 E4] | [A3 D4] | [C4 E4] | [B3 D4]', low: '[G3 B3]:4 | [G3 D4] | [G3 C#4] | [A3 C#4] | [B3 E4] | [A3 D4]', won: '[C4 E4]:2 [A3 D4] | [B3 D4 G4]:4', lost: '[C4 E4]:2 [B3 D4] | [G3 B3 E4]:4' },
      mix: { loud: -26.5, pan: 0.2, eq: [['high', 130], ['low', 3200, 0.6]], insert: [['leslie', { hz: 1.1 }]], send: { room: -15, plate: -18 } } },
  ],
  drums: {
    base: {
      kickTight: all({ call: rows(K, 'a b a c a b d f'), turn: rows(K, 'b a d f b a c d'), lift: rows(K, 'c a d b c a d f'), low: rows(K, 'e f e f a d'), won: 'x...5...x.....5.|x...............', lost: 'x...............|6...............' }, 'kickSeat', { at: [3, 7, 11, 13], v: '45' }),
      snareTight: all({ call: rows(S, 'a a b a a c a d'), turn: rows(S, 'a b a c a a b e'), lift: rows(S, 'a a c b a b a e'), low: rows(S, 'z z a b a d'), won: '....8.......8.89|x...............', lost: '....6...........|................' }, 'snareSeat', { at: [7, 9, 15], v: '34' }),
      hat2: { call: hats('a b a c a d a b', 1), turn: hats('n n b a n n c d', 2), lift: hats('a c b d a b c d', 3), low: hats('n n n n a d', 4) },
    },
    drive: {
      ghostTight: all({ call: rows(N, 'a b c d a b c z'), turn: rows(N, 'b a d c b a d z'), lift: rows(N, 'a c b d a c b z'), low: rows(N, 'z z a b c z') }, 'ghostSeat', { at: [1, 5, 6, 9, 11, 14], v: '34' }),
      open2: { call: rows(O, 'a z a z a z b z'), turn: rows(O, 'c a z b c a z z'), lift: rows(O, 'a c a b a c a z') },
      clap: { turn: rows(C, 'z z z z a a b z'), lift: rows(C, 'a b a b a b a z') },
      conga: { call: '..4..5....4..5..|..4..5.4..4..5..|..4..5....4..54.|..4..5.4..4.5...|..4..5....4..5..|..4.45.4..4..5..|..4..5....4..5.4|................', low: '..4..5....4..5..|..4..5.4..4..5..|..4..5....4..54.|..4..5.4..4.5...|..4..5....4..5..|................' },
      crash2: { lift: '5...............|................|................|................|................|................|................|................', won: '................|7...............' },
    },
  },
  drumMix: { kickTight: { gain: -9, trim: 0.5 }, snareTight: { gain: -9.5, trim: 1, eq: [['shelf-high', 5000, 0.7, -3]] }, ghostTight: { gain: -11.5 }, hat2: { gain: -16.5 }, open2: { gain: -21 }, clap: { gain: -12, lean: -6 }, conga: { gain: -14.5 }, crash2: { gain: -19 } },
  ends: { won: { bars: 2, chords: 'Cmaj7 D | G6', tail: 0.8, fade: 1.8 }, lost: { bars: 2, chords: 'Am7 Bm7 | Em7', tail: 0.6, fade: 1.8 } },
  mix: { rides: { call: -0.6, turn: 0, lift: 1, low: [-2.5, -0.8] }, echo: { left: 0.75, right: 1.5, again: 0.26, low: 350, high: 3200, room: 'plate' }, back: 0.1, drums: { crush: -14, press: { threshold: -15, ratio: 2.1, attack: 0.014, release: 0.1, knee: 6 }, tape: 1 }, master: { eq: [['peak', 500, 0.7, -1.5], ['shelf-high', 3600, 0.7, 1.5]], width: 1.1, glue: { threshold: -17, ratio: 1.7, attack: 0.02, release: 0.15 }, tape: 1, ceiling: -3.5, clip: 1.5 }, masterBase: { ceiling: -5.5 } },
};
