// Some Assembly. STRING THEORY, while the guitar is being built: a table by the window, nobody hurries, each part that fits is a small joy. Waltz time, C major, 96 beats a minute, 44 bars, 82.5 s.
// One tune of eight bars that comes back three times, each time with one more voice: alone with the thumb, with inner tones, in two voices, with turns. In the middle eight it goes to D minor and looks out of the window.
// It must never be taken for the guitar one is about to play: steel strings and fingers, no pickup, no bends, nothing above the ninth fret (C#5), quiet. The drive layer (parts fitted) brings a second guitar far behind, a bass and a held reed.
// The last tone is a C, so that the tuning can begin from there. Our own, from the first note to the last.
export default {
  key: 'education', name: 'Some Assembly', keyOf: 'C major', beat: 30000, bar: 3, join: 9, swing: 0.06, tunes: ['guitar'], loud: { base: -19.5, full: -17 }, folder: '20270201/music', take: { base: { kbps: 64 }, drive: { kbps: 64 } },
  rule: 'Both layers start together and go round from loop.from to loop.to. heat: parts fitted, of all parts.',
  sections: [['first', 8], ['second', 8], ['window', 8], ['third', 8], ['fourth', 8], ['away', 4]],
  chords: { first: 'C | Am | F | G | C/E | F | G7 | C', second: 'C | Am | F | G | C/E | F | G7 | C', window: 'Dm | Am | F | C | Dm | Am | F | G7', third: 'C | Am | F | G | C/E | F | G7 | C', fourth: 'C | Am | F | G | C/E | F | G7 | C', away: 'F | C | G7 | C' },
  parts: [
    { name: 'guitar', layer: 'base', play: 'fingers', with: { ring: 1.1, bright: 2.1, near: -0.02, wide: 0.3, nail: 0.9, seed: 3 }, feel: { strong: 0.72, loose: 9, uneven: 0.09 }, notes: {
      first: 'E4:1 D4, G4 | A4:2 E4:1, | F4:1 E4, A4 | B4:2 G4:1, | G4:1 F4, C5 | A4:2 F4:1, | E4:1 D4, B3 | C4:3',
      second: 'E4:1.5 D4:.5, G4:1 | A4:2 E4:1, | F4:1.5 E4:.5, A4:1 | B4:1.5 A4:.5, G4:1 | G4:1.5 F4:.5, C5:1 | A4:2 F4:1, | E4:1 D4:.5, C4, B3:1 | C4:2 r:1',
      window: 'F4:1.5 E4:.5, D4:1 | C4:1 E4, A4 | A4:1.5 G4:.5, F4:1 | E4:3 | F4:1 A4, C5 | B4:.5 A4 E4:2 | A4:1 C5 A4, | B4:1 A4, F4,',
      third: '[G3 E4]:1 D4, [C4 G4] | [C4 A4]:2 E4:1, | [A3 F4]:1 E4, [C4 A4] | [D4 B4]:2 [B3 G4]:1, | [E4 G4]:1 F4, [E4 C5] | [C4 A4]:2 [A3 F4]:1, | [G3 E4]:1 D4, [F3 B3] | [E3 C4]:3',
      fourth: 'E4:1 D4:.5, E4, G4:1 | A4:1 B4:.5, A4, E4:1 | F4:1 E4:.5, F4, A4:1 | B4:1 C5:.5, B4, G4:1 | G4:1 F4:.5, G4, C5:1 | A4:1 G4:.5, A4, F4:1 | E4:1 D4, B3 | C4:3',
      away: 'A4:1 F4, C4, | G4:1 E4, C4, | F4:1 D4, B3, | C4:3', won: 'A4:1 B4 D4:1, | [E4 C5]:3 | r:3', lost: 'F4:1 E4, D4, | C4:3 | r:3' },
      mix: { loud: -20, pan: 0.08, eq: [['high', 80], ['peak', 230, 0.8, -1], ['peak', 1000, 0.6, -4.5], ['shelf-high', 3000, 0.7, 5]], send: { room: -12, plate: -22 } } },
    { name: 'thumb', layer: 'base', play: 'fingers', with: { ring: 0.9, bright: 1.6, wide: 0.3, nail: 0.7, seed: 4 }, feel: { strong: 0.6, loose: 9, lean: 3, uneven: 0.1 }, notes: {
      first: 'C3:2 G3:1, | A2:2 E3:1, | F2:2 C3:1, | G2:2 D3:1, | E2:2 C3:1, | F2:2 C3:1, | G2:2 F3:1, | C3:1 G3, E3,',
      second: 'C3:1 G3:.5, C4, G3:1, | A2:1 E3:.5, C4, E3:1, | F2:1 C3:.5, A3, C3:1, | G2:1 D3:.5, B3, D3:1, | E2:1 C3:.5, G3, C3:1, | F2:1 C3:.5, A3, C4:1, | G2:1 D3:.5, F3, D3:1, | C3:1 G3:.5, E3, G2:1,',
      window: 'D3:1 A3, F3, | A2:1 E3, A3, | F2:1 C3, A3, | C3:1 G3:.5, C4, G3:1, | D3:1 A3, F3, | A2:1 E3:.5, C4, E3:1, | F2:1 C3, F3, | G2:1 D3, B3,',
      third: 'C3:1 G2, G3, | A2:1 E3, A3, | F2:1 C3, F3, | G2:1 D3, G3, | E2:1 G3, C4, | F2:1 C3, F3, | G2:1 D3, G2, | C3:1 G2, C3,',
      fourth: 'C3:.5 G3, C4, G3, E3, G3, | A2:.5 E3, C4, E3, C4, E3, | F2:.5 C3, A3, C3, C4, A3, | G2:.5 D3, B3, D3, D4, B3, | E2:.5 C3, G3, C4, G3, C3, | F2:.5 C3, A3, C4, A3, C3, | G2:.5 D3, F3, D3, G2:1, | C3:.5 G3, E3, G3, C3:1,',
      away: 'F2:2 A3:1, | E2:2 G3:1, | G2:2 F3:1, | C3:1 G3:.5, E3, C3:1,', won: 'F2:1 G2 G3, | C3:1 G3:.5, C4, G3:1, | r:3', lost: 'F2:2 G2:1 | C3:1 G2:2, | r:3' },
      mix: { loud: -24, pan: -0.05, eq: [['high', 70], ['peak', 1000, 0.6, -3], ['shelf-high', 2600, 0.7, 4]], send: { room: -12 } } },
    // ---- drive: more parts fit, more hands play. A second guitar at the other end of the room, a bass, a reed that holds
    { name: 'far', layer: 'drive', play: 'fingers', with: { ring: 1.3, bright: 2.3, near: 0, wide: 0.5, nail: 0.9, seed: 41 }, feel: { strong: 0.55, loose: 12, lean: 6, uneven: 0.12 }, notes: {
      first: 'r:3 | r:1 C4:.5 E4 A4:1 | r:3 | r:1 D4:.5 G4 D4:1 | r:3 | r:1 C4:.5 F4 C4:1 | r:3 | r:.5 E4 G4 E4 C4:1',
      second: 'r:.5 G4 E4 C4 E4 C4 | r:.5 C4 E4 A4 E4 C4 | r:.5 C4 A3 C4 F4 C4 | r:.5 D4 G4 D4 B3 D4 | r:.5 C4 E4 G4 E4 C4 | r:.5 C4 F4 C4 A3 C4 | r:.5 B3 D4 F4 D4 B3 | r:.5 E4 G4 E4 C4 G3',
      window: 'A4:2 F4:1 | E4:3 | C4:1.5 F4:.5 A4:1 | G4:1.5 E4:.5 C4:1 | D4:1 F4 A4 | A4:1 E4 C4 | F4:1.5 A4:.5 C5:1 | D4:1 F4 B3',
      third: 'r:.5 C4 E4 G4 E4 C4 | r:.5 A3 C4 E4 C4 A3 | r:.5 A3 C4 A3 C4 A3 | r:.5 B3 D4 G4 D4 B3 | r:.5 G3 C4 E4 C4 G3 | r:.5 A3 C4 F4 A4 F4 | r:.5 B3 D4 B3 D4 F4 | r:.5 G4 E4 C4 E4 G4',
      fourth: 'G4:1.5 E4:.5 C4:1 | E4:1.5 A4:.5 C4:1 | A4:1.5 F4:.5 C4:1 | D4:1.5 G4:.5 B4:1 | C5:1.5 G4:.5 E4:1 | C5:1.5 A4:.5 F4:1 | B4:1.5 F4:.5 D4:1 | E4:1.5 G4:.5 E4:1', away: 'r:1 C4:.5 F4 A4:1 | r:1 C4:.5 E4 G4:1 | r:1 B3:.5 D4 F4:1 | r:3',
      won: 'F4:1 G4 B4 | G4:1.5 E4:.5 C4:1 | r:3', lost: 'A4:2 B3:1 | E4:3 | r:3' },
      mix: { loud: -24.8, pan: -0.45, eq: [['high', 170], ['peak', 420, 0.8, -2], ['peak', 1000, 0.6, -2.5], ['shelf-high', 3000, 0.7, 5]], send: { room: -8, plate: -16 } } },
    { name: 'bass', layer: 'drive', bus: 'bass', play: 'upright', with: { long: 1.2, soft: 1.2 }, feel: { strong: 0.62, loose: 9, lean: -14, uneven: 0.08 }, notes: {
      first: 'C2:3 | A1:3 | F1:3 | G1:3 | E1:3 | F1:3 | G1:3 | C2:2 G1:1,', second: 'C2:2 G1:1, | A1:2 E2:1, | F1:2 C2:1, | G1:2 D2:1, | E1:2 G1:1, | F1:2 A1:1, | G1:2 B1:1, | C2:2 r:1',
      window: 'D2:2 A1:1, | A1:2 E2:1, | F1:2 A1:1, | C2:2 G1:1, | D2:2 F1:1, | A1:2 C2:1, | F1:2 C2:1, | G1:1 A1, B1,', third: 'C2:2 G1:1, | A1:2 C2:1, | F1:2 C2:1, | G1:2 D2:1, | E1:2 C2:1, | F1:2 C2:1, | G1:2 D2:1, | C2:3',
      fourth: 'C2:1 G1, C2, | A1:1 E2, C2, | F1:1 C2, A1, | G1:1 D2, B1, | E1:1 G1, C2, | F1:1 A1, C2, | G1:1 A1, B1, | C2:3', away: 'F1:3 | E1:3 | G1:3 | C2:3', won: 'F1:1 G1:2 | C2:3 | r:3', lost: 'F1:2 G1:1 | C2:3 | r:3' },
      mix: { loud: -24, eq: [['shelf-low', 62, 0.7, 4], ['peak', 760, 0.8, 3], ['shelf-high', 1500, 0.7, 4]], mono: 220, press: { threshold: -22, ratio: 2, attack: 0.02, release: 0.2 }, send: { room: -17 } } },
    { name: 'held', layer: 'drive', play: 'bellows', with: { up: 0.4, away: 0.4, cut: 1500, wide: 0.7, seed: 43 }, feel: { strong: 0.6, loose: 12 }, notes: {
      first: 'r:3 | r | r | r | [G3 C4]:3 | [A3 C4]:3 | [G3 B3]:3 | [G3 C4]:3', second: '[G3 E4]:3 | [A3 E4]:3 | [A3 C4]:3 | [B3 D4]:3 | [G3 C4]:3 | [A3 C4]:3 | [B3 D4]:3 | [G3 C4]:3',
      window: '[F3 A3 D4]:3 | [E3 A3 C4]:3 | [F3 A3 C4]:3 | [G3 C4 E4]:3 | [F3 A3 D4]:3 | [E3 A3 C4]:3 | [F3 A3 C4]:3 | [F3 B3 D4]:3', third: '[G3 C4 E4]:3 | [A3 C4 E4]:3 | [F3 A3 C4]:3 | [B3 D4]:3 | [E3 G3 C4]:3 | [A3 C4 F4]:3 | [G3 B3 D4]:3 | [G3 C4 E4]:3',
      fourth: '[G3 C4 E4]:3 | [A3 C4 E4]:3 | [F3 A3 C4]:3 | [B3 D4 G4]:3 | [E3 G3 C4]:3 | [A3 C4 F4]:3 | [G3 B3 D4]:3 | [G3 C4 E4]:3', away: '[A3 C4 F4]:3 | [G3 C4 E4]:3 | [G3 B3 D4]:3 | [G3 C4]:3', won: '[A3 C4]:1 [B3 D4]:2 | [G3 C4 E4]:3 | r:3', lost: '[A3 C4]:2 [G3 B3]:1 | [G3 C4]:3 | r:3' },
      mix: { loud: -27.5, pan: 0.35, eq: [['high', 140], ['peak', 420, 0.8, -2], ['shelf-high', 2000, 0.7, 4]], send: { room: -9, plate: -17 } } },
  ],
  drums: {
    base: { boot: { first: '4..|4..|4..|4..|4..|4..|4..|4..', second: '4..|4..|4..|4..|4..|4..|4..|4..', window: '4..|...|4..|...|4..|...|4..|4..', third: '5..|4..|5..|4..|5..|4..|5..|4..', fourth: '5..|4..|5..|4..|5..|4..|5..|4..', away: '4..|4..|4..|3..', won: '4..|5..|...', lost: '4..|3..|...' } },
    drive: { knock: { second: '.34|.3.|.34|.3.|.34|.3.|.34|.3.', window: '...|..3|...|.3.|...|..3|...|.33', third: '.43|.34|.43|.3.|.43|.34|.43|.3.', fourth: '.43|.34|.43|.34|.43|.34|.44|.3.', won: '.43|...|...' }, sweep: { third: '.4.4.4|.4..4.|.4.4.4|.4..4.|.4.4.4|.4..4.|.4.4.4|.4....', fourth: '.4.4.4|.4.4.4|.4..4.|.4.4.4|.4.4.4|.4.4.4|.4..4.|.4....' } },
  },
  drumMix: { boot: { gain: -5, send: { room: -11 }, loose: 6 }, knock: { gain: -2, pan: 0.2, send: { room: -10 }, loose: 8 }, sweep: { gain: -14, pan: -0.25, send: { room: -11 }, loose: 9, lean: -50 } },
  ends: { won: { bars: 3, chords: 'F:1 G:2 | C | C', tail: 0.4, fade: 1.6 }, lost: { bars: 3, chords: 'F:2 G:1 | C | C', tail: 0.4, fade: 1.6 } },
  mix: { rides: { first: -1, second: 0, window: 0, third: -0.8, fourth: 0.8, away: -1.5 }, back: 0.1, wet: { room: [['low', 6000, 0.6]] }, master: { eq: [], width: 1.05, glue: { threshold: -20, ratio: 1.4, attack: 0.03, release: 0.3 }, tape: 0.7, ceiling: -4, clip: 1.2 }, masterBase: { ceiling: -5.5 } },
};
