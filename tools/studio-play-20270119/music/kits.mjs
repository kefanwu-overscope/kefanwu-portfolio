// How the drums stand in the mix: gain in dB for a stroke at full strength, where, what is taken away, how much room; lean: ms behind the beat; loose: a hand's error in ms.
export const KITS = {
  rock: {
    kick: { gain: -7.5, eq: [['high', 38, 0.8]], send: { room: -17 }, loose: 1.6 }, snare: { gain: -7, send: { room: -8, plate: -15 }, loose: 2.4, lean: 2 }, ghost: { gain: -9, send: { room: -10 }, loose: 3, lean: 2 }, stick: { gain: -13, send: { room: -9, plate: -14 }, loose: 2.5 },
    kickOak: { gain: -9, eq: [['high', 34, 0.8]], send: { room: -19 }, loose: 1.6 }, snareOak: { gain: -8, send: { room: -9, plate: -15 }, loose: 2.4, lean: 2 }, ghostOak: { gain: -12, send: { room: -11 }, loose: 3, lean: 2 },
    tom: { gain: -8.5, pan: -0.35, send: { room: -9, plate: -17 }, loose: 2.5 }, mid: { gain: -8, pan: 0.05, send: { room: -9, plate: -17 }, loose: 2.5 }, floor: { gain: -7.5, pan: 0.4, send: { room: -9, plate: -18 }, loose: 2.5 },
    hat: { gain: -19, pan: -0.3, send: { room: -14 }, loose: 2.2 }, open: { gain: -20, pan: -0.3, send: { room: -14 }, loose: 2.2 }, foot: { gain: -23, pan: -0.3, loose: 3 }, crash: { gain: -15, pan: -0.25, send: { room: -14 }, loose: 2 }, crash2: { gain: -15.5, pan: 0.35, send: { room: -14 }, loose: 2 }, ride: { gain: -20, pan: 0.35, send: { room: -14 }, loose: 2.2 }, bell: { gain: -20, pan: 0.35, send: { room: -14 }, loose: 2.2 }, drop: { gain: -13, send: { room: -14 } },
  },
  machine: {
    kick2: { gain: -7, loose: 0 }, snare2: { gain: -8, send: { room: -13, plate: -19 }, loose: 0.3 }, ghost2: { gain: -12, send: { room: -14 }, loose: 0.8, lean: 1 }, rim2: { gain: -16, pan: 0.2, send: { room: -11, echo: -18 }, loose: 0.5 }, clap: { gain: -17, send: { plate: -13 }, loose: 0.3 },
    kickTight: { gain: -7, loose: 0 }, snareTight: { gain: -8.5, send: { room: -13, plate: -18 }, loose: 0.3 }, ghostTight: { gain: -13, send: { room: -14 }, loose: 0.8, lean: 1 },
    hat2: { gain: -19.5, pan: 0.18, loose: 0.5 }, open2: { gain: -21, pan: 0.18, loose: 0.4 }, shaker: { gain: -22, pan: -0.35, loose: 1 }, ride: { gain: -23, pan: -0.3, loose: 0.8, eq: [['high', 2500, 0.7]] }, crash: { gain: -17, send: { plate: -18 } }, crash2: { gain: -18, pan: 0.3 }, drop: { gain: -10, send: { hall: -16 } }, conga: { gain: -17, pan: -0.4, send: { room: -11 }, loose: 1 }, tumba: { gain: -16, pan: 0.4, send: { room: -11 }, loose: 1 },
  },
  bar: {
    kick3: { gain: -11, send: { bar: -20 }, loose: 3, lean: 4 }, snare3: { gain: -13.5, send: { bar: -10 }, loose: 4, lean: 13 }, stick: { gain: -15.5, pan: 0.12, send: { bar: -9 }, loose: 4, lean: 12 }, brush: { gain: -23, pan: 0.15, send: { bar: -12 }, loose: 5, lean: 6 }, ghost: { gain: -17, send: { bar: -12 }, loose: 5, lean: 8, eq: [['low', 3800, 0.7]] },
    hat: { gain: -23, pan: -0.3, send: { bar: -13 }, loose: 3.5, lean: 3 }, open: { gain: -25, pan: -0.3, send: { bar: -13 }, loose: 3.5, lean: 3 }, foot: { gain: -25, pan: -0.3, send: { bar: -14 }, loose: 3 }, ride: { gain: -23, pan: 0.35, send: { bar: -13 }, loose: 3.5, lean: 2, eq: [['low', 9500, 0.7]] }, bell: { gain: -26, pan: 0.35, send: { bar: -13 }, loose: 3 }, crash: { gain: -22, pan: 0.4, send: { bar: -13 } }, shaker: { gain: -26, pan: -0.45, send: { bar: -14 }, loose: 4, lean: 4 }, conga: { gain: -17, pan: -0.38, send: { bar: -10 }, loose: 5, lean: 5 }, tumba: { gain: -16, pan: -0.22, send: { bar: -10 }, loose: 5, lean: 5 }, slap: { gain: -20, pan: -0.38, send: { bar: -10 }, loose: 5, lean: 5 }, floor: { gain: -13, pan: 0.3, send: { bar: -11 }, loose: 4, lean: 6 },
  },
};
// A small band at night: everything is played with brushes. stir: the hand that never stops; tap: the wires laid on the head; flick: an accent; the ride is touched with the wires too (no ping).
KITS.club = {
  kick3: { gain: -15, send: { bar: -18 }, loose: 3, lean: 2, eq: [['low', 1500, 0.6]] }, stir: { gain: -21, send: { bar: -15 }, loose: 4, lean: -20 }, tap: { gain: -17, pan: 0.08, send: { bar: -12 }, loose: 3.5, lean: 2 }, flick: { gain: -15, pan: 0.08, send: { bar: -11 }, loose: 4, lean: 6 }, floor: { gain: -17, pan: 0.3, send: { bar: -11 }, loose: 5, lean: 4, eq: [['low', 2200, 0.6]] },
  foot: { gain: -22, pan: -0.28, send: { bar: -13 }, loose: 3 }, ride: { gain: -22, pan: 0.32, send: { bar: -13 }, loose: 3, lean: 0, eq: [['high', 700, 0.6], ['low', 11000, 0.6], ['peak', 2300, 0.7, -5]] }, crash: { gain: -24, pan: 0.36, send: { bar: -12 }, eq: [['low', 7000, 0.6]] },
};
export const CHOKES = [['hat', 'open', 'foot'], ['hat2', 'open2']]; // one pair of cymbals each: the next stroke ends the one before
