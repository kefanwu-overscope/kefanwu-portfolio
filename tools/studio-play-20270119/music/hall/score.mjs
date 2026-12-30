// The hall of Project Arcade: the arcade's own theme. D major, 105 beats a minute, 68 bars (155.4 s) before anything comes again. Our own, from the first note to the last.
// The notation is that of ../score.mjs. Two layers that add up: `base` (bass, soft drums, chords: what one hears near a machine) and `open` (the tune, its answers, what stands behind them).
//
// The tune says one small thing three times: a falling step, then a leap up (F# E B, E D B, F# E C#), each time over another chord and the third time higher; between them it falls by fourths (E F# C#); then it climbs to D and lies down on E.
// The electric piano answers with the same thing turned over: a rising step, then a leap down. In the walk the bass says it. So one gesture holds two and a half minutes together.
import { random, hash } from '../dsp.mjs';

/* ---- form: no two neighbours are equally long, so nobody can count along ---- */
const sections = [['door', 4], ['tune', 8], ['walk', 6], ['reply', 8], ['back', 8], ['bridge', 10], ['rest', 4], ['climb', 6], ['lift', 10], ['turn', 4]];
const chords = {
  door: 'Dmaj9 | Gmaj9 | Dmaj9 | Em9 A13sus4',
  tune: 'Dmaj9 | F#m7 | Gmaj9 | Em9 A13sus4 | Bm9 | A/C# | Gmaj9 | Cmaj9',
  walk: 'Dadd9 | Dadd9 | Gadd9 | Gadd9 | Em7 | A7sus4',
  reply: 'Gmaj9 | A13sus4 | F#m7 | Bm9 | Em9 | F#m7 | Gmaj9 | A13sus4',
  back: 'Dmaj9 | F#m7 | Gmaj9 | Em9 F#m7 | Bm9 | A/C# | Gmaj9 | Cmaj9',
  bridge: 'Gmaj9 | F#m7 | Em9 | Dmaj9 | Cmaj9#11 | Cmaj9#11 | Bm9 | E9 | Gmaj9 | A13sus4',
  rest: 'Dadd9 | Dadd9 | Cadd9 | Gadd9',
  climb: 'Em9 | F#m7 | Gmaj9 | A13sus4 | Bm9 | Cmaj9 A13sus4',
  lift: 'Dmaj9 | F#m7 | Gmaj9 | Em9 A13sus4 | Bm9 | A/C# | Gmaj9 | Cmaj9 | Gmaj9 | Em9 A13sus4',
  turn: 'Dmaj9 | Dmaj9 | Cmaj9 | Gmaj9 A13sus4',
};

/* ---- the plucked chords ---- */
const V = {
  D: '[F#3 C#4 E4 A4]', D2: '[A3 D4 F#4 C#5]', D3: '[F#3 A3 E4 A4]', F: '[E3 A3 C#4 F#4]', F2: '[A3 E4 A4 C#5]', G: '[F#3 B3 D4 A4]', G2: '[B3 D4 F#4 A4]', G3: '[G3 D4 F#4 B4]', E: '[G3 B3 D4 F#4]', E2: '[G3 B3 D4 A4]', E3: '[G3 B3 E4 G4]', Q: '[F#3 B3 E4 A4]',
  A: '[G3 D4 F#4 B4]', A2: '[G3 B3 E4 A4]', A3: '[F#3 B3 D4 A4]', B: '[A3 D4 F#4 C#5]', B2: '[F#3 B3 D4 A4]', C: '[E3 B3 D4 G4]', C2: '[G3 B3 E4 B4]', C3: '[G3 D4 E4 B4]', Cs: '[A3 E4 A4 C#5]', Cs2: '[E3 A3 E4 A4]', L: '[E3 B3 D4 F#4]', L2: '[G3 D4 F#4 B4]', N: '[G#3 D4 F#4 B4]',
};
// how the hand strikes a bar: x and y are two shapes (often the same); every way is used a few times only, never twice in a row
const W = {
  a: (x, y = x) => `r:.5 ${x}:.75 r:.25 ${y}:.25' r:.75 ${y}:.75 r:.75`, b: (x, y = x) => `${x}:.5' r:1.25 ${x}:.25' r:.5 ${y}:1 r:.5`, c: (x, y = x) => `r:.75 ${x}:.5 r:.75 ${y}:.25' r:.25 ${y}:.75 r:.75`, d: (x, y = x) => `r:1 ${x}:.25' r:.5 ${y}:1 r:.25 ${y}:.25', r:.75`,
  e: (x, y = x) => `r:.5 ${x}:.5 r:1.25 ${y}:.25' ${y}:.75, r:.75`, f: (x, y = x) => `${x}:.75 r:.75 ${x}:.25', r:.75 ${y}:.75 r:.75`, g: (x, y = x) => `r:.5 ${x}:1.25 r:.75 ${y}:.25' r:.25 ${y}:.5' r:.5`, h: (x, y = x) => `r:.75 ${x}:.25' r:.5 ${x}:.75 r:.5 ${y}:.75 r:.5`,
  two: (x, y) => `r:.5 ${x}:.75 r:.75 ${y}:1 r:.25 ${y}:.25' r:.5`, two2: (x, y) => `${x}:.5' r:.75 ${x}:.25' r:.5 ${y}:.75 r:.5 ${y}:.25' r:.5`, long: (x, y = x) => `r:.5 ${x}:2 r:.75 ${y}:.25', r:.5`, one: (x) => `${x}:3 r:1`,
};
const V2 = (s) => V[s] || (() => { throw new Error(`no shape ${s}`); })(), hand = (text) => text.trim().split(/\s+/).map((w) => { const [way, x, y] = w.split(':'); return W[way](V2(x), y && V2(y)); }).join(' | ');
// broken chords, one string after the other, each ringing on: 1 to 4 the strings of the shape, . a rest, in eighths (8 to a bar) or sixteenths (16)
const broken = (text) => text.trim().split('|').map((bar) => { const [shapes, how] = bar.trim().split(/\s+/), s = shapes.split(':').map((k) => V2(k).slice(1, -1).split(' ')), step = 4 / how.length; return [...how].map((c, i) => (c === '.' ? `r:${step}` : `${s[Math.floor(i * s.length / how.length)][c - 1]}:${step}${i % (how.length / 4) ? ',' : ''}`)).join(' '); }).join(' | ');

/* ---- cymbal and shaker: a hand that keeps the swing and never plays the same bar twice. `on` the eighths, `off` the sixteenths between them, `rests`: how often a stroke is left out ---- */
function hand16(bars, seed, { on = [5, 3, 4, 3], off = 2, often = 0.35, rests = 0.06, until = null } = {}) {
  const c = random(hash('hall', seed)), u = () => 0.5 + 0.5 * c(), out = []; for (let b = 0; b < bars; b++) { let t = ''; for (let i = 0; i < 16; i++) { if (until && b === bars - 1 && i >= until) { t += '.'; continue; } if (i % 2 === 0) { const v = on[(i / 2) % 4] + Math.round(0.9 * c()); t += u() < rests && i ? '.' : Math.max(1, Math.min(8, v)); } else t += u() < often * (i % 4 === 3 ? 1.35 : 0.65) ? Math.max(1, off + Math.round(0.8 * c())) : '.'; } out.push(t); } return out.join('|');
}

export default {
  key: 'hall', name: 'PROJECT ARCADE, the hall', keyOf: 'D major', beat: 27420, swing: 0.19, sections, chords,
  parts: [
    /* ---------------- base ---------------- */
    { name: 'bass', layer: 'base', bus: 'bass', play: 'twoFingers', with: { bottom: 6, growl: 2.7, blend: 0.36, under: 0.72, breath: 0.8, seed: 41, play: { tone: 0.62, near: 4, hold: 0.09 } }, feel: { strong: 0.62, loose: 3.5, lean: 5, uneven: 0.07, range: 0.12 }, notes: {
      door: 'D2:3 r:.5 F#2:.5 | G1:2.5 r:.5 B1:.5 D2 | D2:1.5 r:.25 A1:.25 D2:1 r:.5 F#2 | E2:1 r:.5 G2 A1:1 r:.25 E2 C#2:.5',
      tune: "D2:1.25 r:.25 D2:.25' F#2 A2:.75 r:.25 B2:.5' A2:.5 | F#1:1.5 r:.25 C#2 E2:.75 r:.25 F#2:.5' C#2:.5 | G1:1.25 r:.25 G1:.25' B1 D2:1 r:.25 D2:.25' E2 F#2 | E2:.75 r:.25 B1:.5' D2:.5 A1:1 r:.25 E2 G2 A2 | B1:1.25 r:.25 B1:.25' D2 F#2:.75 r:.25 A2:.5' F#2:.5 | C#2:1.5 r:.25 E2 A2:.75 r:.25 E2:.5' C#2:.5 | G1:1.25 r:.25 D2 G2 F#2:.75' r:.25 D2:.5 B1 | C2:1.5 r:.25 G1 C2:.75 r:.25 B1:.5 C#2",
      walk: "D2:.75 r:.25 D2:.25' r:.25 F#2:.5 E2 B2:.75! A2 | D2:1 r:.5 A1:.25 B1 D2:.5' r:.5 E2 F#2 | G1:.75 r:.25 G1:.25' r:.25 B1:.5 A1 E2:.75! D2 | G1:1 r:.75 D2:.25 G2:.5' r:.25 F#2 E2:.5 D2 | E2:.75 r:.25 E2:.25' G2 r:.5 B2:.75! A2:.25 G2:.5 E2 | A1:1 r:.25 A1:.25' D2 E2 G2:.5' r:.5 A2 F#2",
      reply: "G1:2.25 r:.25 D2:.5 B1:.5' D2:.5 | A1:1.75 r:.25 A1:.25' E2 G2:.5 r:.25 F#2 E2:.5 | F#2:1.5 r:.25 C#2 F#1:1 r:.5 A1 | B1:2.25 r:.25 F#2:.5 B2:.5' A2:.5 | E2:1.5 r:.25 B1 E2:.5' r:.5 F#2:.25 G2:.75 | F#2:1.5 r:.25 C#2 F#2:.75 r:.25 E2:.5 C#2 | G1:1.75 r:.25 G1:.25' A1 B1:.5 D2 B1 | A1:1 r:.25 E2 A2:.5' G2:.5 r:.25 F#2 E2 D2 C#2:.5",
      back: "D2:.75 r:.25 D2:.25' r:.25 A2:.5 F#2:.75 r:.25 E2:.5' F#2:.5 | F#2:1.25 r:.25 E2 C#2 F#1:1 r:.25 A1 C#2:.5 | G1:.75 r:.25 G2:.25' r:.25 D2:.5 B1:1 r:.25 D2 F#2:.5 | E2:1 r:.25 B1 E2:.5' F#2:.75 r:.25 C#2:.5 A1 | B1:.75 r:.25 B1:.25' r:.25 F#2:.5 D2:.75 r:.25 A2:.25' F#2 D2:.5 | C#2:1.25 r:.25 A1 C#2 E2:1 r:.5 E2:.25 A2 | G2:1 r:.25 F#2 D2:.5 G1:1.25 r:.25 B1:.5 | C2:1.75 r:.25 G2:.5 E2 D2 B1",
      bridge: 'G1:3 r:.25 D2 B1:.5 | F#1:2.5 r:.25 C#2 F#2:.5 E2 | E1:3 r:.5 B1 | D2:2.5 r:.25 A1 D2:.5 F#2 | C2:3 r:.25 G1 B1:.5 | C2:1.5 G2:1 E2:.5 D2 C2 | B1:2.75 r:.25 F#2:.5 D2 | E1:2 r:.25 B1 D2:.5 E2 G#1 | G1:2.5 r:.5 G1 B1 | A1:2 r:.25 A1:.25\' B1 D2 E2:.5 G2',
      rest: "r:.5 D2:.25' D2' A2:.75 r:.25 B2:.5 A2 F#2 E2 | D2:1.5 r:.25 F#2 E2:.5 r:.5 D2:.25' B1 A1:.5 | r:.5 C2:.25' C2' G2:.75 r:.25 A2:.5 G2 E2 D2 | G1:1.25 r:.25 B1 D2 G2:.5' r:.25 F#2 D2:.5 D#2",
      climb: "E2:.75 r:.25 E2:.25' r:.25 B1:.5 E2:.75 r:.25 D2:.5 E2 | F#2:.75 r:.25 F#2:.25' r:.25 C#2:.5 F#2:.5' E2:.5 C#2 E2 | G2:.75 r:.25 G2:.25' r:.25 D2:.5 B1:.75 r:.25 D2:.5 G2 | A2:.75 r:.25 A2:.25' r:.25 E2:.5 G2 A1:.75 r:.25 A1:.5 | B1:1 r:.25 F#2 B2:.5' A2:.5 F#2 D2 C#2 | C2:1 r:.25 G2 E2:.5 A1:.75 r:.25 B1:.5 C#2",
      lift: "D2:1 r:.25 D2:.25' F#2:.5 A2:.75 r:.25 B2:.25' A2 F#2:.5 | F#1:1 r:.25 F#1:.25' A1:.5 C#2:.75 r:.25 E2:.25' F#2 C#2:.5 | G1:1 r:.25 D2 G2:.5' D2:.5 B1:.25 r:.25 D2:.5 F#2 | E2:.75 r:.25 E2:.25' B1 G2:.5 A1:.75 r:.25 E2:.25' G2 A1:.5 | B1:1 r:.25 B1:.25' D2:.5 F#2:.75 r:.25 B2:.5' A2:.25 F#2 | C#2:1 r:.25 E2 A2:.5' E2:.5 C#2 r:.25 A1 C#2 A1 | G1:1 r:.25 G1:.25' B1 D2 G2:.75 r:.25 F#2:.5 D2 | C2:1 r:.25 C2:.25' E2:.5 G2:.75 r:.25 B2:.25' G2 D2:.5 | G1:1.5 r:.25 B1 D2:.75 r:.25 E2:.5 D2 | E2:.75 r:.25 B1:.5 D2 A1:1 r:.25 A1:.25' E2 C#2",
      turn: "D2:2.5 r:.5 A1 B1 | D2:1.5 r:.25 F#2 E2:.5 D2:.5' r:.5 C#2:.5 | C2:2.25 r:.25 G1:.5 C2 B1 | G1:1 r:.25 D2 G2:.5' A1:.75 r:.25 E2:.5 C#2", end: 'D2:2.25 r:.25 A1:1.5 | D2:4' },
      mix: { loud: -20.5, eq: [['peak', 70, 0.7, 0.5], ['peak', 145, 0.8, 2.5], ['peak', 320, 0.8, -2], ['peak', 850, 0.8, 3.5], ['low', 3000, 0.6]], press: { threshold: -22, ratio: 3, attack: 0.02, release: 0.16 }, duck: 2, mono: 250, rides: { door: -1.5, bridge: -1, turn: -1 } } },
    { name: 'comp', layer: 'base', play: 'oneGuitar', with: { seed: 43, play: { pickup: 1, tone: 0.88, pick: 0.16, near: 4, spread: 0.007, hold: 0.05, loose: 0.005 }, amp: { gain: 1.1, tight: 110, bite: 0.5, second: 0.9, body: -1.5, cabinet: 'open', top: 8000 } }, feel: { strong: 0.5, lean: 4, loose: 5, range: 0.13, uneven: 0.09 }, notes: {
      door: hand('one:D long:G long:D3 two:E:A2'), tune: hand('a:D c:F b:G two:E3:A2 g:B2 h:Cs2 f:G2 d:C'), reply: hand('long:G c:A f:F2 d:B2 a:E2 h:F g:G2 b:A2'), back: hand('h:D3 b:F2 g:G two2:E2:F c:B d:Cs2 a:G3 e:C2'),
      climb: hand('d:E3 a:F c:G f:A e:B2 two2:C:A2'), lift: hand('b:D a:F2 h:G2 two:E2:A c:B2 g:Cs f:G d:C3 h:G2 two2:E:A3'), turn: hand('one:Q') + ' | r:4 | r:4 | r:4', end: `r:.5 ${V.D}:3.5 | r:4` },
      mix: { loud: -24.5, pan: -0.16, eq: [['high', 170], ['peak', 420, 0.8, -1.5], ['peak', 2900, 0.7, -1], ['shelf-high', 5000, 0.7, 1]], press: { threshold: -20, ratio: 2.2, attack: 0.012, release: 0.18 }, insert: [['chorus', { hz: 0.45, deep: 0.0016, mix: 0.4 }]], duck: 1.2, send: { room: -13, plate: -17, echo: -21 }, rides: { door: -1.5, reply: -0.5, climb: [-1.5, 0], lift: 0.8 } } },
    { name: 'broken', layer: 'base', play: 'bareGuitar', with: { seed: 47, pickup: 2, tone: 0.75, pick: 0.2, near: 4, loose: 0.006, ring: 30000 }, feel: { strong: 0.45, lean: 6, loose: 6, range: 0.1, uneven: 0.1 }, notes: {
      bridge: broken('G 1.3.24.. | F2 .1.23.4. | E2 1..34.2. | D .1.342.. | L 1.2.4.3. | L2 .13..42. | B2 1..24.3. | N .1.2.43. | G3 1.3..42. | A2 .1.23.4.'), door: 'r:4 | ' + broken('G2 ....2.4. | D ...4..3. | E:A2 ........') },
      mix: { loud: -26.5, pan: 0.2, eq: [['high', 170], ['peak', 500, 0.8, -1.5], ['peak', 2800, 0.8, -1]], press: { threshold: -22, ratio: 2, attack: 0.015, release: 0.25 }, insert: [['chorus', { hz: 0.38, deep: 0.0018, mix: 0.45 }]], duck: 0.8, send: { plate: -11, room: -16, echo: -16 } } },
    { name: 'bed', layer: 'base', play: 'saws', with: { voices: 5, apart: 8, cut: 480, more: 420, follow: 0.3, opens: 0.8, closes: 2.2, stays: 0.8, up: 0.55, away: 0.7, res: 0.02, kind: 'soft', wide: 0.8 }, feel: { strong: 0.5 }, notes: {
      door: '[C#4 E4]:4 | [B3 D4] | [A3 E4] | [B3 D4]:2 [B3 D4]', tune: '[C#4 E4]:4 | [C#4 E4] | [B3 D4] | [B3 D4]:2 [B3 E4] | [A3 D4]:4 | [A3 E4] | [B3 D4] | [B3 E4]', reply: '[B3 D4]:4 | [B3 D4] | [A3 C#4] | [A3 D4] | [B3 D4] | [A3 C#4] | [B3 D4] | [B3 E4]', back: '[C#4 E4]:4 | [C#4 F#4] | [B3 F#4] | [B3 D4]:2 [A3 C#4] | [A3 D4]:4 | [A3 E4] | [B3 D4] | [B3 E4]',
      bridge: '[B3 D4]:4 | [A3 C#4] | [B3 D4] | [A3 C#4] | [B3 E4] | [B3 D4] | [A3 D4] | [B3 D4] | [B3 D4] | [B3 E4]', climb: '[B3 D4]:4 | [C#4 E4] | [D4 F#4] | [D4 A4] | [D4 F#4] | [E4 G4]:2 [D4 A4]', lift: '[C#4 E4]:4 | [C#4 F#4] | [B3 F#4] | [B3 D4]:2 [B3 E4] | [A3 D4]:4 | [A3 E4] | [B3 D4] | [B3 E4] | [B3 F#4] | [B3 D4]:2 [B3 D4]', turn: '[B3 E4]:4 | r | r | r', end: '[C#4 E4]:4 | [A3 F#4]:4' },
      mix: { loud: -31, eq: [['high', 210], ['low', 2400, 0.7]], duck: 2.5, send: { plate: -12 }, rides: { bridge: 1.5, climb: [-1, 1] } } },

    /* ---------------- open ---------------- */
    { name: 'tune', layer: 'open', play: 'flue', sings: true, with: { seed: 5, bright: 1.12, breath: 1.7 }, feel: { strong: 0.62, lean: -8, loose: 5, range: 0.12, uneven: 0.05 }, notes: {
      tune: 'F#5:.75 E5:.75 B5:1.5 A5:1 | A5:.5= E5:.5 F#5:.75 C#5:1.25~ r:1 | E5:.75 D5:.75 B5:1.5 A5:1 | A5:.5= G5:.5 F#5:.75 E5:1.25~ r:1 | F#5:.75 E5:.75 C#6:1.5 B5:1 | B5:.5= A5:.5 F#5 A5 B5 C#6:1.5 | D6:1.5~ B5:.5 A5:.75 F#5:1.25 | F#5:.5= D5:.5 E5:2~ r:1',
      back: 'F#5:.75 E5:.75 B5:1.5 A5:1 | A5:.5= E5:.5 F#5 E5:.25 F#5 C#5:1~ r:1 | E5:.75 D5:.75 B5:1.5 A5:1 | A5:.5= G5:.5 F#5:.75 E5:.75 r:1.5 | F#5:.75 E5:.75 C#6:1.5 B5:1 | B5:.5= A5:.5 F#5:.25 A5 B5:.5 C#6:2 | D6:1~ C#6:.25 D6 B5:.5 A5:.75 F#5:1.25 | F#5:.5= G5:.5 E5:2~ r:1',
      lift: 'F#5:.75 E5:.75 B5:1.5 A5:1 | A5:.5= E5:.5 F#5:.75 C#5:1.25~ r:1 | E5:.5 E5:.25 D5:.75 B5:1.5 A5:1 | A5:.5= G5:.25 A5 G5 F#5:.75 E5:1 r:1 | F#5:.75 E5:.75 C#6:1.5 B5:1 | B5:.5= A5:.5 B5 C#6:.75 E6:1.75 | D6:1.5~ B5:.5 A5:.75 F#5:1.25 | F#5:.5= D5:.5 E5:1.75~ r:1.25 | F#5:.75 E5:.75 B5:1.5 A5:1 | A5:.5= E5:.5 F#5 D5:2.5~', turn: 'D5:1.5= r:2.5 | r:4 | r | r' },
      mix: { loud: -20.8, eq: [['high', 230], ['peak', 3200, 0.7, 0.5]], press: { threshold: -20, ratio: 2, attack: 0.02, release: 0.25 }, send: { plate: -12, echo: -17, room: -18 }, rides: { tune: -0.3, back: 0, lift: 1.2 } } },
    { name: 'under', layer: 'open', play: 'oneGuitar', with: { seed: 53, play: { pickup: 2, tone: 0.5, pick: 0.25, near: 6, vib: 0.2, loose: 0.006 }, amp: { gain: 1.2, tight: 90, bite: 0.5, second: 0.9, body: -1, cabinet: 'open', top: 4500 } }, of: 'tune', down: 12, only: ['tune', 'back', 'lift'], feel: { strong: 0.55, lean: 6, loose: 5, uneven: 0.08 }, mix: { loud: -28.5, pan: 0.12, eq: [['high', 180], ['peak', 2600, 0.7, -3]], send: { room: -14, plate: -16 } } },
    { name: 'second', layer: 'open', play: 'flue', sings: true, with: { seed: 6, bright: 0.85, breath: 1.3 }, feel: { strong: 0.52, lean: -2, loose: 7, uneven: 0.06 }, notes: { lift: 'r:4 | r | r | r | D5:.75 C#5:.75 F#5:1.5 E5:1 | E5:.5= C#5:.5 E5 E5:.75 A5:1.75 | F#5:1.5 D5:.5 D5:.75 B4:1.25 | B4:1 G4:1.75 r:1.25 | D5:.75 B4:.75 F#5:1.5 D5:1 | D5:.5= B4:.5 A4 F#4:2.5', turn: 'F#4:1.5= r:2.5 | r:4 | r | r' }, mix: { loud: -26.3, pan: -0.25, eq: [['high', 230], ['peak', 3000, 0.7, -3]], send: { plate: -10, echo: -20 } } },
    { name: 'answer', layer: 'open', play: 'epiano', with: { bark: 0.95, bell: 0.85, long: 1.15 }, feel: { strong: 0.52, lean: 7, loose: 6, range: 0.13, uneven: 0.08 }, notes: {
      door: 'r:4 | r:2.5 B4:.25 D5 A4:1 | r:4 | r:4',
      reply: 'r:1 A4:.75 B4 D4:1.5 | r:.5 E4 F#4 A4 B4:.75 A4:1.25 | r:1 B4:.75 C#5 E4:1.5 | r:.5 F#4 A4 B4 C#5:.75 B4:1.25 | r:1 D5:.75! E5 G4:1.5 | r:.5 A4 C#5 E5 [A4 F#5]:1! [A4 E5] | r:.5 [F#4 D5]:.75 [D4 B4] A4:.5 B4 [F#4 D5]:1 | [G4 E5]:2 r:2',
      back: 'r:4 | r:3 A4:.25, C#5 E5:.5 | r:4 | r:2.75 A4:.25, C#5:.5 E5 | r:4 | r | r | r:3 B4:.25, D5 G5:.5',
      bridge: 'r:4 | r:3 E5:.25, F#5 A5:.5 | r:4 | r:2.5 A4:.25, C#5 E5:1 | r:4 | r:3 G4:.25, B4 D5:.5 | r:4 | r:2.5 B4:.25, D5 F#5:1 | r:4 | r',
      climb: 'r:.5 B4 D5:.75 E5:1.25 r:1 | r:.5 C#5 E5:.75 F#5:1.25 r:1 | r:.5 D5 F#5:.75 A5:1.25 r:1 | r:.5 E5 G5:.75 B5:1 A5:.5 r:.75 | F#5:.75 E5 D5:1 B4:.5 A4:1 | r:4',
      lift: 'r:4 | r:3 E4:.25, A4 C#5:.5 | r:4 | r:3 B4:.25, D5 G4:.5 | r:4 | r | r | r:3 D5:.25, G5 B4:.5 | r:4 | r', turn: 'r:2 F#4:.75 E4 r:.5 | B4:1.5 A4:1 r:1.5 | r:4 | r', end: 'r:1 F#4:.75, E4 B4:1.5, | [D4 A4]:4,' },
      mix: { loud: -22.6, pan: 0.1, eq: [['high', 190], ['peak', 2400, 0.7, -0.5], ['shelf-high', 4500, 0.7, 1]], insert: [['bent', { push: 1.2, lean: 0.06 }], ['sway', { hz: 3.1, deep: 0.3 }]], press: { threshold: -20, ratio: 2, attack: 0.02, release: 0.2 }, send: { plate: -12, room: -16, echo: -18 }, rides: { door: -4, back: -3, bridge: -3, climb: [-2, 0], lift: -3, turn: -2.5 } } },
    { name: 'bows', layer: 'open', play: 'ensemble', with: { players: 7, up: 0.3, cut: 3600, away: 0.45, wide: 0.75 }, feel: { strong: 0.58, uneven: 0.05 }, notes: {
      bridge: 'B4:3 D5:1 | C#5:3 A4:1 | B4:2.5 G4:.5 A4:1 | F#4:4 | E5:3 D5:1 | B4:2 F#4 | D5:3 C#5:1 | B4:2 G#4 | A4:2 B4 | D5:1.5 E5:2.5' },
      mix: { loud: -22.5, eq: [['high', 260], ['peak', 2500, 0.8, -1.5]], send: { plate: -10, hall: -18 }, rides: { bridge: [-1.5, 0.8] } } },
    { name: 'low', layer: 'open', play: 'ensemble', with: { players: 6, up: 0.6, cut: 3200, away: 0.7, wide: 0.9 }, feel: { strong: 0.5 }, notes: {
      bridge: 'D4:4 | E4 | D4 | C#4 | G4:2 E4 | D4:4 | F#4 | D4 | D4 | A4:2 G4', climb: '[G4 B4]:4 | [A4 C#5] | [B4 D5] | [B4 E5] | [D5 F#5] | [E5 G5]:2 [D5 G5]', lift: '[E4 C#5]:4 | [E4 C#5] | [D4 B4] | [D4 B4]:2 [E4 B4] | [F#4 B4]:4 | [E4 C#5] | [D4 B4] | [E4 B4] | [D4 B4] | [D4 B4]:2 [D4 B4]' },
      mix: { loud: -28.5, eq: [['high', 280], ['peak', 2600, 0.8, -1.5]], duck: 1, send: { plate: -9 }, rides: { climb: [-4, 1], lift: -2 } } },
    { name: 'spark', layer: 'open', play: 'bareGuitar', with: { seed: 59, pickup: 1, tone: 0.92, pick: 0.12, near: 7, loose: 0.005, hold: 0.04 }, feel: { strong: 0.42, lean: 2, loose: 4, range: 0.12, uneven: 0.12 }, notes: {
      climb: broken('E2 ................ | F ..3...4...3..4.. | G ..4..3..2...4.3. | A ..3.4..3..4.2.3. | B ..2.34..3.4.2.3. | C:A2 2.3.4.3.2.3.....'),
      lift: broken('D ..3..4....3..2.. | F2 ...2..3....2.3.. | G2 ..2...3..2...4.. | E2:A ..3..4....2..3.. | B ...3..2...3...2. | Cs ..2..3...2..3... | G3 ...2...3..2..4.. | C2 ..3...2...3.4... | G ...3..4...3..2.. | E:A2 ..2..3...3......') },
      mix: { loud: -28, pan: 0.38, eq: [['high', 260], ['peak', 3000, 0.8, 0]], insert: [['chorus', { hz: 0.6, deep: 0.0014, mix: 0.4 }]], send: { plate: -13, echo: -14 }, rides: { climb: [-3, 0.5], lift: -2.5 } } },
  ],
  drums: { base: {
    kick: {
      door: '6...............|........6.......|6..........4....|6.......5..4....',
      tune: '7.....4.6.......|7.......6..4....|7.....5...6.....|7..4....6.......|7.....4.6..4....|7.......5.6.....|7..4..5...6...4.|7.....4.6.....5.',
      walk: '7...5.....5.....|7.....4.6...4...|7...5.....6.....|7......46.......|7...5.....5..4..|7....45.6.....5.',
      reply: '6.........5.....|6......4..5.....|6.....4.5.......|6.........5...4.|6.....4...5.....|6......45.......|6......4..5.4...|6....4..5....4..',
      back: '7...4...6..4....|7....4..6....4..|7...5...6.......|7.....4.6..4....|7...5.....6.....|7....4..6.....4.|7....4..6....4..|7......46...4.5.',
      bridge: '6...............|6.........5.....|6...............|6........4......|6.............4.|6.....5.........|6..........4....|6.......5.......|6...............|6.......4..4.5..',
      rest: '7.........5..4..|7.....4...5.....|7.........6.....|7....4..6...4...',
      climb: '6...4.....5.....|6...5...5...4...|6...4.....5..4..|6...5...5...4...|7....4..6...4...|7....4..........',
      lift: '8....45.6..4....|8....45...6.....|7....4..6...5...|7...45..6..4....|8....4..6...5...|8....45...6...4.|7....45.6.......|8....4..6..4....|7.....4.6...5...|7...4...6....4..',
      turn: '6...............|6.....4...5.....|6...............|6....4..5.......', end: '6...............|................' },
    tick: { door: '................|............4...|....4.......5...|....4.......5..3', tune: '....6.......6...|....6.......6...|....5.......6..3|....6.......6...|....6.......6...|....5....3..6...|....6.......6...|....6.......6.4.', reply: '....5.......5...|....5.......6...|....5.....3.5...|....6.......5...|....5.......5...|....5.......6..3|....6.......5...|....5.......6...', bridge: '................|........5.......|........4.......|........5.....3.|........4.......|........5.......|........5....3..|........5.......|........4.......|........5...4.4.', turn: '....4.......4...|....5.......5...|....4.......4...|....5.......4..3' },
    snare: { walk: '....6.......6...|....6.......7...|....6.......6...|....6.......7..3|....7.......6...|....6.......7.4.', back: '....7.......7...|....6.......7...|....7.......7...|....7.......6..4|....7.......7...|....6.......7...|....7.......7...|....7.......7.4.', rest: '....6.......5...|....5.......6...|....6.......6...|....6.......6..4', climb: '....5.......5...|....5.......6...|....6.......5...|....6.......6...|....6.......6.4.|....6...5.55.6..', lift: '....7.......7...|....8.......7...|....7.......7..4|....7.......8...|....8.......7...|....7.......8...|....7....3..8...|....8.......7...|....7.......7...|....7.......7.45' },
    ghost: { walk: '.......3.3.....2|......3....3....|.......2.3......|.3.....3.....3..|.......3.2.....3|.......2.3......', back: '.......2........|.........3.....2|.......3.2......|......2.........|.......2.3.....2|.........2......|.......3........|......2..3......', rest: '.......4.3.....3|..3....3.....3..|.......3.4....2.|......3..3......', climb: '................|.......2........|.........3......|.......3.2......|.......3.3.....2|.2......3..3..44', lift: '.......3.2......|......2..3.....2|.......3........|.........3......|.......2.3.....3|.......3.2......|......3..2......|.......3.3.....2|.......2........|......3..3......' },
    hat: { door: '................|................|4...3...4...3...|4.3.3...4.3.3.2.', tune: hand16(8, 'tune', { often: 0.22 }), walk: hand16(6, 'walk', { on: [4, 4, 5, 3], often: 0.42, rests: 0.1 }), reply: hand16(8, 'reply', { on: [4, 2, 4, 3], off: 1, often: 0.2, rests: 0.12 }), back: hand16(8, 'back', { often: 0.32 }), climb: hand16(6, 'climb', { on: [4, 3, 4, 3], often: 0.3, until: 12 }), lift: hand16(10, 'lift', { on: [5, 4, 5, 4], often: 0.36, rests: 0.04 }), turn: hand16(4, 'turn', { on: [4, 2, 3, 2], off: 1, often: 0.12, rests: 0.2 }) },
    shaker: { bridge: hand16(10, 'bridge', { on: [4, 2, 4, 2], off: 2, often: 0.8, rests: 0.02 }), rest: hand16(4, 'rest', { on: [4, 3, 4, 3], off: 2, often: 0.75, rests: 0.04 }), lift: hand16(10, 'lift shaker', { on: [3, 2, 4, 2], off: 1, often: 0.6, rests: 0.05 }) },
    conga: { walk: '......3...4.....|................|..3...4.........|..........3.4...|................|......4..34..4..', rest: '..4...4....4.3..|......4...4.....|..4..34....4....|...4..4...4..4.4', bridge: '................|..........3.4...|................|......3.....4...|................|..........4..3..|................|......3...4.....|................|......4..3..4...', lift: '................|......3...4.....|................|..........3.4...|................|......4...3.....|................|..........4..3..|................|......3..4......' },
    tumba: { walk: '...........4....|................|...........4....|................|..........4....3|................', rest: '..........3.....|...4.........4..|..........4...3.|................', bridge: '................|.............3..|................|................|................|..............3.|................|................|................|.............4..', lift: '................|................|................|................|................|............3...|................|................|................|................' },
  } },
  tunes: ['tune', 'answer', 'bows'],
};
