// The scenes of the film: the round, who plays it (tools/play-tests/scan-people.mjs), which deal and which hand; `when` is the moment the scene is about, `lead` and `tail` the seconds
// kept before and after it; `fast`: seconds at the beginning that are played without pictures. In all no more than 25 s.
module.exports = [
  { round: 1, who: 'very good', seed: 7, hand: 2, fast: 0, when: (s) => s.wanted === 1, lead: 3.4, tail: 0.5 },
  { round: 2, who: 'very good', seed: 7, hand: 3, fast: 2, when: (s) => s.wanted === 2, lead: 2, tail: 0.4 },
  { round: 3, who: 'very good', seed: 9, hand: 4, fast: 3, when: (s, e) => e.includes('turned'), lead: 2.8, tail: 0.7 },
  { round: 4, who: 'very good', seed: 5, hand: 4, fast: 4, when: (s) => s.wanted === 2, lead: 1.7, tail: 0.3 },
  { round: 5, who: 'very good', seed: 7, hand: 3, fast: 4, when: (s, e) => s.wanted === 3, lead: 2, tail: 0.4 },
  { round: 6, who: 'very good', seed: 6, hand: 4, fast: 2, when: (s) => s.wanted === 2, lead: 1.9, tail: 0.4 },
  { round: 8, who: 'newcomer', seed: 6, hand: 4, fast: 3, when: (s, e) => e.includes('bump'), lead: 1.2, tail: 0.9 },
  { round: 9, who: 'very good', seed: 3, hand: 1, fast: 8, when: (s, e) => e.includes('over'), lead: 0.9, tail: 5.1 },
];
