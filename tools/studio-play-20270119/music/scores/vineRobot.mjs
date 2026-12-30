// Tip First. GROWTH SPURT: something alive pushes forward, stops, thinks, pushes on. A small real band in a dry room: two players at wooden bars, a jug, a round low reed, hands. 6/8, G major, 96 dotted beats a minute, 64 bars, 80 s.
// Counted in eighths (beat 10000, six to a bar; the player counts two of them as one). The right hand of the bars plays in threes, the left in twos.
// The tune grows like the robot: nearly the same start four times, and its top climbs each time (G, A, B, D); then a rest, as if it had to look round the corner. In the middle (air) the bars roll and nobody claps.
// The skin creaks between 300 and 900 Hz and that is a sign for the player, so the reed's tones stay under 300 Hz. The way out runs on the game's own beat: no more music there, but less.
// Our own, from the first note to the last.
const twos = (a, b, c) => `${a}:2 ${b}:2, ${c}:2,`, threes = (a, b) => `${a}:3 ${b}:3,`, up3 = (a, b, r = 'r') => `${r}:1 ${a}:1, ${b}:1 ${r}:1 ${b}:1, ${a}:1,`;
export default {
  key: 'vineRobot', name: 'Tip First', keyOf: 'G major', beat: 10000, bar: 6, count: 2, join: 24, tunes: ['bars', 'reed'], loud: { base: -19, full: -16 }, folder: '20270201/music', take: { base: { kbps: 80 }, drive: { kbps: 80 } },
  rule: 'Both layers start together and go round from loop.from to loop.to. heat: how fast the tip grows.',
  sections: [['sprout', 8], ['climb', 8], ['turn', 8], ['higher', 8], ['air', 8], ['again', 8], ['corner', 8], ['reach', 8]],
  chords: { sprout: 'G | G | C | C | Em7 | D | G | D7', climb: 'G | G | C | Am | Em | D | C | D7', turn: 'C | D | Bm | Em | C | D7 | G | G', higher: 'G | G | C | C | Em | D | G | D7', air: 'Em | Em | C | C | Am | Am | D | D7', again: 'G | G | C | C | Em7 | D | C | D7', corner: 'C | D | Bm | Em | Am | D7 | G | G', reach: 'C | C | D | D | Em | C | D | D7' },
  parts: [
    { name: 'bars', layer: 'base', play: 'bars', with: { hard: 0.62, middle: 69, wide: 0.45, seed: 5 }, feel: { strong: 0.72, loose: 9, uneven: 0.1 }, notes: {
      sprout: 'D4:1 D4, B3, G4:2! E4:1 | D4:2 G3:1 r:3 | D4:1 D4, C4, A4:2! G4:1 | E4:2 C4:1 r:3 | D4:1 D4, B3, B4:2! A4:1 | G4:2 F#4:1 r:1 D4:1, E4, | G4:1 A4 B4 D5:2! B4:1 | A4:1 F#4 D4 C4 A3 F#3',
      climb: 'G4:2 B4:2 A4:2 | G4:1 D4, E4, G4:3 | E4:2 G4:2 A4:2 | C5:3 r:1 B4:1, A4, | B4:2 G4:2 E4:2 | F#4:1 A4 F#4, D4:3 | E4:1 G4, C5 B4:2 G4:1 | A4:3 r:1 D4:1, F#4,',
      turn: 'r:1 C5:1 r:1 B4:1 G4, E4, | r:1 D5:1 r:1 C5:1 A4, F#4, | r:1 D5:1 r:1 B4:1 F#4, D4, | E4:1 G4 B4! r:3 | C5:1 G4, E4, C5 G4, E4, | D5:1 A4, F#4, D5 C5 A4 | B4:1 G4, D4, B3 D4, G4, | B4:3! r:3',
      higher: 'B4:1 B4, A4, D5:2! B4:1 | A4:2 G4:1 r:3 | C5:1 C5, B4, E5:2! D5:1 | C5:2 G4:1 r:3 | B4:1 B4, A4, G5:2! E5:1 | D5:2 A4:1 r:1 F#4:1, A4, | B4:1 D5 E5 D5:2 B4:1 | C5:1 A4 F#4 D4 r:2',
      air: 'B4:6~ | A4:3~ G4:3~ | G4:6~ | E4:3~ D4:3~ | C5:6~ | B4:3~ A4:3~ | A4:6~ | F#4:3~ D4:1 E4 F#4',
      again: 'D4:1 D4, B3, G4:2! E4:1 | D4:2 G3:1 r:1 A3:1, B3, | D4:1 D4, C4, A4:2! G4:1 | E4:2 C4:1 r:1 D4:1, E4, | D4:1 D4, B3, B4:2! A4:1 | G4:2 F#4:1 r:3 | G4:1 A4 B4 E5:2! D5:1 | C5:1 A4 F#4 D4 C4 A3',
      corner: 'E4:1 G4, C5 r:1 B4:1 G4, | F#4:1 A4, D5 r:1 C5:1 A4, | F#4:1 B4, D5 r:1 B4:1 F#4, | G4:1 B4, E5! r:3 | A4:1 C5, E5 D5 C5, A4, | F#4:1 A4, C5 B4 A4, F#4, | G4:1 D4, B3, G4 D4, B3, | G4:3! r:3',
      reach: 'C4:1 E4, G4 E4, G4, C5 | D4:1 E4, G4 E4, G4, C5 | D4:1 F#4, A4 F#4, A4, D5 | E4:1 F#4, A4 F#4, A4, E5 | E4:1 G4, B4 G4, B4, E5 | G4:1 C5, E5 C5, E5, G5! | F#4:1 A4, D5 A4, D5, F#5! | A5:2! F#5:1 r:3',
      won: 'D4:1 D4, C4, C5:2 A4:1 | F#4:1 A4 B4 D5 E5 F#5 | G5:3! r:3 | r:6', lost: 'D4:1 D4, C4, E4:2 C4:1 | D4:2 A3:1 r:1 A3:1, F#3, | G3:3 r:3 | r:6' },
      mix: { loud: -21, pan: 0.1, eq: [['high', 110], ['peak', 420, 0.8, -2], ['shelf-high', 2500, 0.7, 5]], send: { room: -13, plate: -24 } } },
    { name: 'left', layer: 'base', play: 'bars', with: { hard: 0.3, middle: 55, wide: 0.35, long: 0.85, seed: 9 }, feel: { strong: 0.58, loose: 9, uneven: 0.1 }, notes: {
      sprout: `${twos('G3', 'D3', 'B3')} | ${threes('G3', 'B3')} | ${twos('G3', 'E3', 'G3')} | ${threes('E3', 'G3')} | ${twos('G3', 'E3', 'B3')} | ${threes('A3', 'F#3')} | ${twos('G3', 'D3', 'G3')} | r:6`,
      climb: `${threes('D3', 'G3')} | ${twos('B3', 'G3', 'D3')} | ${threes('G3', 'E3')} | ${twos('A3', 'E3', 'A3')} | ${threes('G3', 'E3')} | ${twos('F#3', 'A3', 'F#3')} | ${threes('G3', 'E3')} | ${twos('F#3', 'A3', 'C4')}`,
      turn: `G3:1 r:2 G3:1, r:2 | A3:1 r:2 A3:1, r:2 | F#3:1 r:2 F#3:1, r:2 | G3:3 r:3 | ${twos('G3', 'E3', 'G3')} | ${twos('A3', 'F#3', 'A3')} | ${threes('G3', 'D3')} | G3:3 r:3`,
      higher: `${twos('G3', 'D3', 'B3')} | ${twos('G3', 'B3', 'D4')} | ${twos('G3', 'E3', 'C4')} | ${twos('G3', 'C4', 'E4')} | ${twos('G3', 'E3', 'B3')} | ${twos('A3', 'F#3', 'D3')} | ${twos('G3', 'D3', 'G3')} | r:6`,
      air: 'G3:6~, | B3:6~, | E3:6~, | G3:6~, | E3:6~, | E3:6~, | F#3:6~, | A3:3~, r:3', again: `${twos('G3', 'D3', 'B3')} | ${threes('G3', 'D3')} | ${twos('G3', 'E3', 'G3')} | ${threes('E3', 'G3')} | ${twos('G3', 'E3', 'B3')} | ${threes('A3', 'F#3')} | ${twos('G3', 'E3', 'G3')} | r:6`,
      corner: `G3:1 r:2 E3:1, r:2 | A3:1 r:2 F#3:1, r:2 | F#3:1 r:2 B3:1, r:2 | G3:3 r:3 | ${threes('A3', 'E3')} | ${twos('A3', 'F#3', 'C4')} | ${threes('G3', 'D3')} | G3:3 r:3`,
      reach: `${twos('G3', 'E3', 'G3')} | ${twos('G3', 'E3', 'G3')} | ${twos('A3', 'F#3', 'A3')} | ${twos('A3', 'F#3', 'A3')} | ${twos('B3', 'G3', 'B3')} | ${twos('C4', 'G3', 'C4')} | ${twos('D4', 'A3', 'D4')} | [F#3 C4]:3 r:3`,
      won: `${twos('G3', 'E3', 'G3')} | ${twos('A3', 'F#3', 'A3')} | [G3 B3]:3 r:3 | r:6`, lost: `${twos('G3', 'E3', 'G3')} | F#3:3 r:3 | D3:3 r:3 | r:6` },
      mix: { loud: -25.5, pan: -0.35, eq: [['high', 90], ['peak', 300, 0.8, -2], ['shelf-high', 2200, 0.7, 4]], send: { room: -13 } } },
    { name: 'jug', layer: 'base', bus: 'bass', play: 'jug', with: { wind: 1.4, seed: 13 }, feel: { strong: 0.7, loose: 9, lean: -8, uneven: 0.09 }, notes: {
      sprout: 'G2:2 r:1 D2:2, r:1 | G2:2 r:2 A2:1, B2:1, | C2:2 r:1 G2:2, r:1 | C2:2 r:4 | E2:2 r:1 B1:2, r:1 | D2:2 r:1 A1:1.5, r:1.5 | G1:2 r:1 B1:2, r:1 | D2:1 r:1 C2:1, A1:1 r:2',
      climb: 'G1:2 r:1 D2:2, r:1 | B1:2 r:1 G1:2, r:1 | C2:2 r:1 E2:1, D2, C2, | A1:2 r:1 E2:2, r:1 | E2:2 r:1 G2:1, F#2, E2, | D2:2 r:1 A1:2, r:1 | C2:2 r:1 G1:2, r:1 | D2:2 r:1 A1:1, B1, C2,',
      turn: 'C2:1.5 r:1.5 r:3 | D2:1.5 r:1.5 r:3 | B1:1.5 r:1.5 r:3 | E2:2 r:4 | C2:2 r:1 G1:2, r:1 | D2:2 r:1 A1:1, C2, D2, | G2:2 r:1 D2:1, B1, A1, | G1:3 r:3',
      higher: 'G2:2 r:1 D2:2, r:1 | G2:1 F#2, E2, D2 B1, A1, | C2:2 r:1 G2:2, r:1 | C2:1 D2, E2, G2:2 r:1 | E2:2 r:1 B1:2, r:1 | D2:2 r:1 F#2:1, E2, D2, | G1:2 r:1 B1:2, r:1 | D2:1 r:1 C2:1, A1:1 r:2',
      air: 'E2:4 r:2 | r:6 | C2:4 r:2 | r:6 | A1:4 r:2 | r:6 | D2:4 r:2 | r:3 C2:1, B1, A1,', again: 'G1:2 r:1 D2:2, r:1 | G2:2 r:2 A2:1, B2:1, | C2:2 r:1 G2:2, r:1 | C2:2 r:2 D2:1, C2:1, | E2:2 r:1 B1:2, r:1 | D2:2 r:4 | C2:2 r:1 G1:2, r:1 | D2:1 r:1 C2:1, A1:1 r:2',
      corner: 'C2:1.5 r:1.5 r:2 C2:1, | D2:1.5 r:1.5 r:2 D2:1, | B1:1.5 r:1.5 r:2 B1:1, | E2:2 r:4 | A1:2 r:1 E2:2, r:1 | D2:2 r:1 A1:2, r:1 | G2:1 r:1 D2:1, B1:1 r:1 A1:1, | G1:3 r:3', reach: 'C2:2 r:1 G1:2, r:1 | C2:2 r:1 E2:1, D2, C2, | D2:2 r:1 A1:2, r:1 | D2:2 r:1 F#2:1, E2, D2, | E2:2 r:1 B1:2, r:1 | C2:2 r:1 G1:2, r:1 | D2:2 r:1 A1:1, D2, F#2, | D2:2 r:4',
      won: 'C2:2 r:1 G1:2, r:1 | D2:1 r:1 D2:1, A1:1 r:1 D2:1, | G1:4 r:2 | r:6', lost: 'C2:2 r:1 G1:2, r:1 | D2:2 r:4 | G1:4, r:2 | r:6' },
      mix: { loud: -21, eq: [['high', 34, 0.7], ['peak', 240, 0.8, 2], ['shelf-high', 900, 0.7, 4]], mono: 200, press: { threshold: -20, ratio: 2.4, attack: 0.015, release: 0.12 }, send: { room: -17 } } },
    // ---- drive: it grows. The reed walks up and slides back, the second pair of bars stands above the first, hands
    { name: 'reed', layer: 'drive', play: 'reed', with: { dark: 0.9, breath: 1.4, shake: 16, swell: 0.55, seed: 17, top: 4600 }, feel: { strong: 0.68, loose: 9, lean: 11, uneven: 0.08 }, notes: {
      sprout: 'r:6 | r:3 B2:1 C3 D3 | E3:4 r:2 | r:3 C3:1 D3 E3 | G3:3 E3:3 | F#3:4 r:2 | B2:1 C3 D3 E3 F#3 G3 | A3:3/ D3:3',
      climb: 'G3:3 D3:3 | B2:3 D3:1 E3 F#3 | G3:3 E3:3/ | C3:3 r:3 | E3:3 G3:3 | F#3:3 r:1 D3:1 E3 | C3:2 D3:1 E3:3 | F#3:3 r:3',
      turn: 'r:3 C3:1 E3 G3 | r:3 D3:1 F#3 A3 | r:3 B2:1 D3 F#3 | r:3 E3:1 F#3 G3 | C4:3 G3:3/ | A3:3 F#3:3/ | G3:1 F#3 E3 D3 C3 B2 | G2:3 r:3',
      higher: 'D3:1 E3 F#3 G3:3 | r:3 B2:1 C3 D3 | E3:3 C4:3 | G3:3/ E3:3 | G3:1 A3 B3 E3:3 | F#3:4 r:2 | D3:1 E3 G3 B3:3 | A3:3/ F#3:3',
      air: 'r:6 | r:3 G3:1, A3, B3, | C4:4, r:2 | r:3 E3:1, F#3, G3, | A3:4, r:2 | r:3 C3:1, D3, E3, | F#3:4, r:2 | A3:3/, F#3:3,',
      again: 'B2:3 G2:3/ | r:3 B2:1 C3 D3 | E3:4 r:2 | r:3 C3:1 D3 E3 | G3:3 B3:3 | A3:4 r:2 | C3:1 D3 E3 G3 A3 B3 | C4:3/ F#3:3',
      corner: 'r:2 G3:1 E3:2 r:1 | r:2 A3:1 F#3:2 r:1 | r:2 F#3:1 D3:2 r:1 | r:3 E3:1 F#3 G3 | A3:3 E3:3/ | F#3:3 C4:3/ | B3:1 A3 G3 D3 B2 A2 | G2:3 r:3',
      reach: 'E3:3 G3:3 | C4:3/ G3:3 | F#3:3 A3:3 | D4:3/ A3:3 | G3:3 B3:3 | C4:3 E3:3/ | D3:1 E3 F#3 A3 B3 C4 | D4:3 r:3', won: 'E3:3 G3:3 | A3:1 B3 C4 D4:3 | B3:4 r:2 | r:6', lost: 'E3:3 C3:3 | D3:1 C3 A2 D3:3/ | B2:4 r:2 | r:6' },
      mix: { loud: -22.5, pan: 0.32, eq: [['high', 85], ['peak', 480, 0.8, -3], ['peak', 1500, 0.8, 3], ['shelf-high', 3000, 0.7, 4]], press: { threshold: -20, ratio: 2.2, attack: 0.015, release: 0.15 }, send: { room: -12, plate: -22 } } },
    { name: 'above', layer: 'drive', play: 'bars', with: { hard: 0.75, middle: 78, wide: 0.5, long: 0.7, seed: 29 }, feel: { strong: 0.52, loose: 9, uneven: 0.14 }, notes: {
      sprout: `r:6 | ${up3('G4', 'B4')} | r:6 | ${up3('G4', 'C5')} | r:6 | ${up3('A4', 'D5')} | r:1 B4:1, G4, r:1 B4:1, D5 | r:6`, climb: `${up3('D5', 'B4')} | ${up3('B4', 'D5')} | ${up3('C5', 'E5')} | ${up3('A4', 'E5')} | ${up3('G4', 'B4')} | ${up3('A4', 'D5')} | ${up3('C5', 'G4')} | ${up3('A4', 'C5')}`,
      turn: `r:2 E5:1 r:3 | r:2 F#5:1 r:3 | r:2 F#5:1 r:3 | r:3 G5:1 E5, B4, | ${up3('E5', 'G5')} | ${up3('F#5', 'A5')} | ${up3('D5', 'G5')} | r:3 B4:1, D5, G5,`, higher: `${up3('D5', 'G5')} | r:3 G5:1 D5, B4, | ${up3('E5', 'G5')} | r:3 G5:1 E5, C5, | ${up3('E5', 'B4')} | ${up3('D5', 'F#5')} | ${up3('D5', 'G5')} | r:4 F#5:1, A5,`,
      air: 'r:6 | r | r | r | r | r | r | r:3 F#5:1, A5, C5,', again: `r:6 | ${up3('B4', 'D5')} | r:6 | ${up3('C5', 'E5')} | r:6 | r:3 D5:1 A4, F#4, | ${up3('E5', 'G5')} | r:6`, corner: `r:3 G5:1, r:2 | r:3 A5:1, r:2 | r:3 F#5:1, r:2 | r:3 G5:1 E5, B4, | ${up3('C5', 'E5')} | ${up3('C5', 'F#5')} | ${up3('B4', 'D5')} | r:3 B4:1, D5, G5,`,
      reach: `${up3('G5', 'E5')} | ${up3('G5', 'C5')} | ${up3('A5', 'F#5')} | ${up3('A5', 'D5')} | ${up3('G5', 'B4')} | ${up3('G5', 'C5')} | ${up3('A5', 'F#5')} | r:6`, won: `${up3('G5', 'E5')} | ${up3('A5', 'F#5')} | r:1 B5:1 D5, G5:3 | r:6`, lost: 'r:6 | r | r | r' },
      mix: { loud: -26.5, pan: -0.5, eq: [['high', 250], ['shelf-high', 3000, 0.7, 4]], send: { room: -11, plate: -20 } } },
  ],
  drums: {
    base: {
      knock: { sprout: '4..2..|3..2.2|4..2..|3..2..|4..2..|3..2.2|4..2..|4.....', climb: '4..2..|3.2..2|4..22.|3..2..|4.2...|3..2.2|4..2.2|3.2.2.', turn: '4.....|4.....|4....2|4.....|4..2..|3..2.2|4..2..|4.....', higher: '4..2..|32.2..|4..2.2|3.22..|4.2.2.|3..2.2|4..22.|4.....', air: '3.....|......|3.....|......|3.....|......|3.....|...2.2', again: '4..2..|3..2.2|4..2..|3..2..|4..2..|3.....|4..2.2|4.....', corner: '4.....|4.....|4....2|4.....|4..2..|3..2.2|4..2..|4.....', reach: '4..2..|3..2.2|4.2.2.|3..22.|4..2.2|32.2..|4.2.22|4.....', won: '4..2..|3.2.2.|4.....|......', lost: '3..2..|3.....|3.....|......' },
      knockUp: { sprout: '..2..3|...3..|..2..3|...3..|..2..3|...3..|..2..3|......', climb: '..2..3|.2.3..|..2.3.|...3.2|.2...3|..23..|..2..3|...3.3', turn: '..3...|..3...|..3...|..4...|..2..3|...3..|..2..3|......', higher: '..2..3|...3.2|.22..3|.2.3..|..2.3.|..23.2|..23.3|......', again: '..2..3|...3..|..2..3|...3.2|..2..3|......|..2..3|......', corner: '..3...|..3...|..3...|..4...|..2..3|.2.3..|..2..3|......', reach: '..2..3|...3..|..2..3|...3.2|..2..3|...3..|..3..3|......', won: '..2..3|..3..3|......|......', lost: '..2..2|......|......|......' },
    },
    drive: {
      hands: { sprout: '......|...5..|......|...5.3|......|..35..|...4..|...5.5', climb: '...5..|.3.5..|...5..|...5.3|..35..|.3.5.2|...54.|...545', turn: '......|......|......|..5...|...5..|...5.2|..35..|..5...', higher: '...5..|...5.2|.3.5..|...5.4|..35..|...5.3|.3.5.2|...4.5', again: '......|...5..|......|..35..|...5..|......|...5.3|.4.5.5', corner: '......|......|......|..5..3|...5..|.3.5.3|...54.|..5...', reach: '...5..|.3.5..|...5.3|.2.54.|..35.2|...5..|.3.5.4|5.....', won: '...5..|...5.5|6.....|......' },
      boot: { sprout: '5.....|5....3|5.....|5..2..|5.....|5...3.|5..2.3|5.....', climb: '6.....|5....3|6..3..|5...3.|6.....|5..2.3|6...3.|5.3..4', turn: '5.....|5.....|5....2|6.....|6..3..|5....3|6..2..|6.....', higher: '6.....|5...3.|6..3..|5....3|6.....|5..3.3|6...2.|6.....', again: '6..2..|5....3|6.....|5...3.|6..3..|6.....|6..3.2|6.....', corner: '5.....|5....2|5.....|6.....|6...3.|5....3|6..3..|6.....', reach: '6.....|5....3|6..3..|5...3.|6..2.3|5..3..|6..4.4|6.....', won: '6.....|6..4.4|6.....|......' },
      shaker: { climb: '312312|312313|213312|313312|312213|312323|322312|313313', turn: '......|......|......|......|312312|312313|312312|3.....', higher: '312312|213312|312323|313312|322312|312213|312313|3.....', again: '......|......|312312|312313|312312|3.....|312312|3.....', corner: '......|......|......|......|312312|312313|312312|3.....', reach: '312312|312323|213312|313312|322312|312313|323323|3.....', won: '312312|313313|3.....|......' },
      triangle: { climb: '......|......|......|......|......|......|......|4.....', higher: '4.....|......|......|......|......|......|......|......', air: '3.....|......|......|......|3.....|......|......|......', reach: '4.....|......|......|......|4.....|......|......|4.....', won: '......|......|4.....|......' },
    },
  },
  drumMix: { knock: { gain: 5, pan: -0.15, send: { room: -11 }, loose: 8 }, knockUp: { gain: 5, pan: 0.25, send: { room: -11 }, loose: 9 }, hands: { gain: 2.5, pan: 0.12, send: { room: -7, plate: -18 }, loose: 8, lean: -8 }, boot: { gain: -1, send: { room: -13 }, loose: 6 }, shaker: { gain: 1.5, pan: -0.4, send: { room: -13 }, loose: 6, lean: -26 }, triangle: { gain: -11, pan: 0.5, send: { room: -11, plate: -16 }, loose: 5 } },
  ends: { won: { bars: 4, chords: 'C | D | G | G', tail: 0.3, fade: 1.2 }, lost: { bars: 4, chords: 'C | D7 | G | G', tail: 0.3, fade: 1.2 } },
  mix: { rides: { sprout: -0.8, climb: 0, turn: 0, higher: 0.8, air: -1.5, again: 0, corner: 0, reach: 1 }, back: 0.06, wet: { room: [['low', 6500, 0.6]] }, drums: { press: { threshold: -20, ratio: 1.7, attack: 0.015, release: 0.12, knee: 8 }, tape: 0.7 }, master: { eq: [], width: 1.2, glue: { threshold: -18, ratio: 1.5, attack: 0.03, release: 0.2 }, tape: 0.8, ceiling: -3.5, clip: 1.5 }, masterBase: { ceiling: -5 } },
};
