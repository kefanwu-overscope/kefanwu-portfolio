// First Return. POINT CLOUD NINE: the lights are out, and the room comes back one point at a time.
// C with a raised fourth (lydian), 72 beats a minute and no drum: one glass bowl asks, the room answers late. 24 bars, 80 s: dark 8, wide 8 (the way out over A minor and B minor, where it opens), home 8.
// The tune: a third down, a step up that is caught by the hand, a leap that stays (G E F# B). The F# is always short: the game's own signs are chords of C, E and G, and a long F# would rub against them.
// The beam patters and whirrs over all of it (420 to 3000 Hz), so no tone lies long above 1 kHz; the low battery has a beat of its own in the game, so there is none here.
// Our own, from the first note to the last.
const turn = (five, bars, start = 0, rest = 7) => { let k = start; return Array.from({ length: bars }, () => Array.from({ length: 8 }, () => { const at = k++; return at % rest === rest - 2 ? 'r:.5' : `${five[at % five.length]}:.5${at % 5 === 3 ? '' : ','}`; }).join(' ')).join(' | '); }; // five tones over eights: it comes round only after five bars
export default {
  key: 'scanner', name: 'First Return', keyOf: 'C lydian', beat: 40000, join: 24, rings: 21, tunes: ['bowl'], loud: { base: -19.5, full: -16.5 }, folder: '20270201/music', take: { base: { kbps: 80 }, drive: { kbps: 80 } },
  rule: 'Both layers start together and go round from loop.from to loop.to. heat: how much of the room has been found.',
  sections: [['dark', 8], ['wide', 8], ['home', 8]],
  chords: { dark: 'Cmaj7 | Cmaj7 | D/C | D/C | Cmaj7 | Am/C | D/C | Cmaj7', wide: 'Am9 | Am9 | Bm7 | Bm7 | Em9 | Em9 | D | D', home: 'Cmaj7 | Cmaj9 | D/C | D/C | Am/C | Cmaj7 | D/C | Cmaj7' },
  parts: [
    { name: 'bowl', layer: 'base', play: 'bowls', with: { long: 0.8, bright: 1, wander: 0.55, seed: 7, touch: 1 }, feel: { strong: 0.72, loose: 14, uneven: 0.08 }, notes: {
      dark: 'G4:1.5 E4:.5 F#4:.5m B4:1.5 | r:3 D5:1 | A4:4 | r:2 D4:1 E4:1 | G4:1.5 E4:.5 F#4:.5m E5:1.5 | r:2 C5:.5 B4:1.5 | A4:2 F#4:1m r:1 | r:2 G4:2',
      wide: 'C5:1.5 A4:.5 B4:.5m E5:1.5 | r:3 G4:1 | A4:2 D5:2 | r:2 F#4:1m A4:1 | B4:1.5 G4:.5 A4:.5m D5:1.5 | r:3 F#4:1m | A4:2 E5:2 | r:2 D5:1 B4:1',
      home: 'G4:1.5 E4:.5 F#4:.5m B4:1.5 | r:1 D5:1 E5:2 | A4:3 r:1 | r:2 D4:1 F#4:1m | C5:1.5 B4:.5 A4:.5m E5:1.5 | r:3 B4:1 | D5:2 A4:2 | r:2 G4:1 D4:1', won: 'A4:.5 F#4:.5m B4:1 D5:2 | [E4 G4 C5]:4', lost: 'G4:1.5 E4:.5 B3:2 | [C4 G4]:4,' },
      mix: { loud: -20.5, send: { hall: -9, echo: -13 } } },
    { name: 'deep', layer: 'base', bus: 'bass', play: 'saws', with: { voices: 5, apart: 7, wide: 0.6, cut: 210, more: 620, follow: 0.3, opens: 2.6, closes: 2.4, stays: 0.7, res: 0.1, up: 1.7, fall: 2, stay: 0.85, away: 1.4, sub: 0.5, air: 0.02 }, feel: { strong: 0.62, loose: 10 }, notes: {
      dark: '[C2 G2]:4 | [C2 G2]:4= | [C2 A2]:4 | [C2 A2]:4= | [C2 G2]:4 | [C2 A2]:4 | [C2 A2]:4 | [C2 G2]:4', wide: '[A1 E2]:4 | [A1 E2]:4= | [B1 F#2]:4 | [B1 F#2]:4= | [E2 B2]:4 | [E2 B2]:4= | [D2 A2]:4 | [D2 A2]:4=',
      home: '[C2 G2]:4 | [C2 G2]:4= | [C2 A2]:4 | [C2 A2]:4= | [C2 A2]:4 | [C2 G2]:4 | [C2 A2]:4 | [C2 G2]:4', won: '[D2 A2]:4 | [C2 G2]:4', lost: '[A1 E2]:4 | [C2 G2]:4' },
      mix: { loud: -21.5, eq: [['high', 34, 0.7], ['peak', 190, 0.8, 2]], mono: 110, send: { hall: -17 } } },
    { name: 'breath', layer: 'base', play: 'air', with: { narrow: 9, peak: 0.5, seed: 3, top: 0.5 }, feel: { strong: 0.6 }, notes: {
      dark: 'r:4 | r | G4:4 | D4:4 | r | r | A4:4 | G4:4', wide: 'r:4 | r | F#4:4 | B4:4 | r | r | D4:4 | A4:4', home: 'r:4 | r | D4:4 | A4:4 | r | r | A4:4 | G4:4', won: 'r:4 | r', lost: 'r:4 | r' },
      mix: { loud: -28.5, eq: [['high', 200], ['peak', 2200, 0.7, -5], ['low', 9000, 0.6]], send: { hall: -10 } } },
    // ---- drive: the space between the tones fills with the same scale, as the picture does
    { name: 'rubbed', layer: 'drive', play: 'bowls', with: { rub: 1, up: 1.3, away: 1.8, wander: 0.8, seed: 21 }, feel: { strong: 0.62, loose: 20 }, notes: {
      dark: '[G3 E4]:4 | [G3 E4]:4= | [A3 D4]:4 | [A3 D4]:4= | [G3 C4]:4 | [A3 E4]:4 | [A3 D4]:4 | [G3 E4]:4', wide: '[C4 E4]:4 | [B3 E4]:4 | [A3 D4]:4 | [B3 D4]:4 | [B3 E4]:4 | [G3 D4]:4 | [A3 D4]:4 | [A3 E4]:4',
      home: '[G3 E4]:4 | [B3 D4]:4 | [A3 D4]:4 | [A3 D4]:4= | [C4 E4]:4 | [G3 E4]:4 | [A3 D4]:4 | [G3 D4]:4', won: '[A3 D4]:4 | [G3 C4 E4]:4', lost: '[A3 E4]:4 | [G3 C4]:4' },
      mix: { loud: -23, eq: [['high', 120], ['shelf-high', 1500, 0.7, 3]], send: { hall: -11 } } },
    { name: 'turning', layer: 'drive', play: 'bowls', with: { long: 0.36, bright: 1.7, wander: 1, seed: 33, touch: 1.3 }, feel: { strong: 0.55, loose: 9, uneven: 0.14 }, notes: {
      dark: `${turn(['G4', 'E5', 'D5', 'E4', 'B4'], 2)} | ${turn(['A4', 'D5', 'E5', 'D4', 'A4'], 2, 16)} | ${turn(['G4', 'E5', 'D5', 'E4', 'B4'], 1, 32)} | ${turn(['A4', 'E5', 'D5', 'E4', 'G4'], 1, 40)} | ${turn(['A4', 'D5', 'E5', 'D4', 'A4'], 1, 48)} | ${turn(['G4', 'E5', 'D5', 'E4', 'B4'], 1, 56)}`,
      wide: `${turn(['A4', 'E5', 'G4', 'D5', 'E4'], 2)} | ${turn(['D5', 'A4', 'B4', 'E5', 'D4'], 2, 16)} | ${turn(['B4', 'E5', 'G4', 'D5', 'E4'], 2, 32)} | ${turn(['A4', 'D5', 'E5', 'B4', 'D4'], 2, 48)}`,
      home: `${turn(['G4', 'E5', 'D5', 'E4', 'B4'], 2, 3)} | ${turn(['A4', 'D5', 'E5', 'D4', 'A4'], 2, 19)} | ${turn(['A4', 'E5', 'D5', 'E4', 'G4'], 1, 35)} | ${turn(['G4', 'E5', 'D5', 'E4', 'B4'], 1, 43)} | ${turn(['A4', 'D5', 'E5', 'D4', 'A4'], 1, 51)} | ${turn(['G4', 'E5', 'D5', 'E4', 'B4'], 1, 59)}`, won: 'A4:.5, D5, E5, D4, A4, D5, E5, B4, | r:4', lost: 'r:4 | r' },
      mix: { loud: -25, send: { hall: -10, echo: -12 } } },
    { name: 'warm', layer: 'drive', play: 'ensemble', with: { players: 7, up: 1.1, away: 1.2, cut: 900, swell: 0.4, wide: 0.9 }, feel: { strong: 0.6, loose: 12 }, notes: {
      dark: '[C3 G3]:4 | [C3 G3]:4= | [D3 A3]:4 | [D3 A3]:4= | [C3 G3]:4 | [C3 A3]:4 | [D3 A3]:4 | [C3 G3]:4', wide: '[A2 E3 C4]:4 | [A2 E3 B3]:4 | [B2 F#3 D4]:4 | [B2 F#3 A3]:4 | [E3 B3]:4 | [E3 G3 B3]:4 | [D3 A3]:4 | [D3 A3 E4]:4',
      home: '[C3 G3 E4]:4 | [C3 G3 D4]:4 | [D3 A3]:4 | [D3 A3 E4]:4 | [C3 A3 E4]:4 | [C3 G3]:4 | [D3 A3]:4 | [C3 G3]:4', won: '[D3 A3]:4 | [C3 G3 E4]:4', lost: '[A2 E3]:4 | [C3 G3]:4' },
      mix: { loud: -23.5, eq: [['high', 100], ['peak', 260, 0.8, -1.5]], send: { hall: -14 } } },
  ],
  drums: { base: {}, drive: {} }, drumMix: {},
  ends: { won: { bars: 2, chords: 'D/C | C', tail: 1.2, fade: 2.6 }, lost: { bars: 2, chords: 'Am | C', tail: 1, fade: 2.6 } },
  mix: { rides: { dark: -1, wide: 1.2, home: 0 }, echo: { left: 0.75, right: 1.5, again: 0.42, low: 250, high: 2600, room: 'hall' }, back: 0.2, wet: { hall: [['low', 5200, 0.6]] }, master: { eq: [['peak', 560, 0.6, -2.5], ['shelf-high', 2600, 0.6, 4]], width: 1.15, glue: { threshold: -18, ratio: 1.4, attack: 0.04, release: 0.4 }, tape: 0.8, ceiling: -3.5, clip: 1.2 }, masterBase: { ceiling: -5 } },
};
