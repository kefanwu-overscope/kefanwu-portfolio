// Stand-ins for the solo game's songs: made by rule from scales and broken chords in the shape that solo-songs.js has (solo.md, "The song"). No piece of music, and
// not shipped: they carry the tests of the rules, which must not change when a real song does. Each brings one difficulty at a time.
//   creep   starts at 1.6 beats a second and ends at 3.3, low and even, then twice as many notes: the slow beginning a newcomer meets first
//   sing    long notes that are bent and shaken, call and answer with breaths; carries no `tile` marks, so the rules must read it themselves
//   arches  broken chords that rise ten notes a second to two struck chords, then long notes, then the storm again
//   rain    ten notes a second: the same note over and over, then a fall down the scale
const OPEN = [40, 45, 50, 55, 59, 64];
// A minor over two octaves and a third under one hand (fifth fret), low to high
const HAND = [[0, 5], [0, 7], [0, 8], [1, 5], [1, 7], [1, 8], [2, 5], [2, 7], [3, 4], [3, 5], [3, 7], [4, 5], [4, 6], [4, 8], [5, 5], [5, 7], [5, 8]];
const mod = (a, n) => ((a % n) + n) % n, round = (x) => Math.round(x * 1e5) / 1e5;

// tempo: [[beat, beats a minute], ...], in straight lines between; seconds are summed in small steps, which is near enough for a stand-in
function clockOf(tempo) {
  const FINE = 32, table = [0]; const bpm = (beat) => { let k = 0; while (k < tempo.length - 2 && tempo[k + 1][0] <= beat) k++; const [b0, v0] = tempo[k], [b1, v1] = tempo[k + 1] || [b0 + 1, v0]; return v0 + (v1 - v0) * Math.min(1, Math.max(0, (beat - b0) / (b1 - b0))); };
  return (beat) => { const n = Math.floor(beat * FINE + 1e-6); while (table.length <= n + 1) table.push(table.at(-1) + 60 / bpm((table.length - 0.5) / FINE) / FINE); return table[n] + (table[n + 1] - table[n]) * (beat * FINE - n); };
}
// line: [step of HAND or null for a rest, beats, { accent phrase how bend vib also }]
function build({ key, name, tempo, inBar, line, ring = 2, marks = true }) {
  const clock = clockOf(tempo), notes = []; let beat = 0;
  for (const [step, beats, more = {}] of line) {
    if (step !== null) {
      const [string, fret] = HAND[step], at = clock(beat), long = clock(beat + beats) - at, near = (every) => Math.abs(beat / every - Math.round(beat / every)) < 1e-6;
      notes.push({ i: notes.length, at: round(at), long: round(long), string, fret, beat: round(beat), beats, midi: OPEN[string] + fret, strength: more.accent ? 0.9 : 0.7, accent: !!more.accent, phrase: !!more.phrase || !notes.length, how: more.how || 'pick',
        bend: more.bend ? [[0.03, 0], [Math.min(0.24, 0.4 * long), more.bend]].map((p) => p.map(round)) : null, vib: more.vib && long > 0.5 ? { from: 0.3, depth: 0.38, rate: 5.4 } : null, also: more.also ? more.also.map((one) => [...HAND[one]]) : null,
        ...(marks ? { tile: near(1) || beats >= 1 ? 1 : near(0.5) ? 2 : 3 } : {}) });
    }
    beat += beats;
  }
  const count = Math.ceil(beat / inBar - 1e-6), bars = Array.from({ length: count + 1 }, (unused, i) => round(clock(i * inBar))), one = 60 / tempo[0][1]; let sticks = 4; while (sticks * one < 2) sticks += 2;
  return { key, name, composer: '', words: '', level: 1, beatsInBar: inBar, bpm: tempo[0][1], bars, sections: [{ name: 'All', at: 0, bar: 0 }], lead: sticks * one, click: Array.from({ length: sticks }, (unused, i) => (i - sticks) * one), seconds: round(bars.at(-1) + ring), notes };
}

function creep() {
  const line = [], walk = [0, 2, 4, 3, 5, 4, 2, 1]; // eighths that go up and come back, with a longer last note
  for (let bar = 0; bar < 22; bar++) {
    const up = bar < 6 ? 0 : bar < 12 ? 3 : bar < 17 ? 7 : 9, turn = bar % 2 ? 1 : 0;
    if (bar < 15) walk.slice(0, 6).forEach((s, i) => line.push([up + (turn ? walk[7 - i] : s), 0.5, { phrase: i === 0 && !(bar % 2) }])), line.push([up + (turn ? 0 : 4), 1, { accent: bar % 4 === 3 }]);
    else for (let q = 0; q < 4; q++) for (let s = 0; s < (q === 3 ? 2 : 4); s++) line.push([up - 2 + walk[(q * 2 + s + turn) % 8], q === 3 ? 0.5 : 0.25, { phrase: q + s === 0 }]);
  }
  line.push([9, 1, { accent: true, phrase: true }], [null, 1], [4, 1, { accent: true }], [null, 1], [0, 4, { accent: true, vib: true }]);
  return build({ key: 'creep', name: 'Creep', tempo: [[0, 96], [32, 104], [88, 196], [104, 200]], inBar: 4, line });
}
function sing() {
  const line = []; const calls = [[9, 11, 12], [11, 12, 14], [12, 14, 16], [9, 12, 11]];
  for (let bar = 0; bar < 11; bar++) {
    const [a, b, c] = calls[bar % 4], call = bar % 2 === 0;
    if (call) line.push([a, 0.5, { phrase: true }], [b, 0.5, { how: 'slide' }], [c, 2, { bend: 2, vib: true, accent: bar % 4 === 0 }], [null, 1]);
    else { const third = 1 / 3; for (let q = 0; q < 2; q++) line.push([a + 2 - q, third, { phrase: q === 0 }], [a + 1 - q, third, { how: 'pull' }], [a - q, third]); line.push([a - 2, 1.5, { vib: true }], [null, 0.5]); }
  }
  line.push([4, 1, { phrase: true, accent: true }], [6, 1], [3, 2, { vib: true, accent: true }]);
  return build({ key: 'sing', name: 'Sing', tempo: [[0, 58], [64, 58]], inBar: 4, line, marks: false });
}
function arches() {
  const line = [], roots = [0, 0, 3, 4, 0, 5, 3, 4], chord = [0, 2, 4, 7, 9, 11];
  const storm = (bars, from) => { for (let bar = 0; bar < bars; bar++) { const root = roots[(bar + from) % 8]; for (let s = 0; s < 12; s++) line.push([Math.min(16, root + chord[mod(s % 6 + Math.floor(s / 6), 6)] - (root > 4 ? 1 : 0)), 0.25, { phrase: s === 0 && bar % 2 === 0 }]); const top = Math.min(16, root + 11); line.push([top, 0.5, { accent: true, also: [top - 2, top - 4] }], [top, 0.5, { also: [top - 2, top - 4] }]); } };
  storm(10, 0); for (let bar = 0; bar < 6; bar++) line.push([11 + bar % 3, 1.5, { vib: true, phrase: bar % 2 === 0 }], [10 + bar % 3, 0.5], [9 + bar % 4, 1], [8, 0.5], [9, 0.5]); storm(10, 2);
  line.push([4, 1, { accent: true, phrase: true, also: [2, 0] }], [null, 1], [0, 2, { accent: true, vib: true, also: [2, 4] }]);
  return build({ key: 'arches', name: 'Arches', tempo: [[0, 150], [108, 150]], inBar: 4, line });
}
function rain() {
  const line = [];
  for (let bar = 0; bar < 40; bar++) {
    const top = 16 - (bar % 5), kind = bar % 4;
    if (bar % 10 === 9) { line.push([top, 1, { accent: true, phrase: true }], [top - 2, 1], [top - 4, 1, { accent: true, vib: true }]); continue; }
    for (let s = 0; s < 12; s++) line.push([kind < 2 ? top - (s >= 6 ? 1 : 0) : Math.max(0, top - s), 0.25, { phrase: s === 0 && kind % 2 === 0 }]);
  }
  line.push([14, 1, { accent: true, phrase: true }], [9, 1], [4, 1, { accent: true, vib: true }]);
  return build({ key: 'rain', name: 'Rain', tempo: [[0, 150], [123, 150]], inBar: 3, line });
}
export const STANDINS = Object.freeze([creep(), sing(), arches(), rain()]);
