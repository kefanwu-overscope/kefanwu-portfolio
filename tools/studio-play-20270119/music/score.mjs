// How a score is written, and how it is checked by itself. A score is data (scores/<key>.mjs); this file reads it into notes and holds every note against its chord.
//
// A line of music, bar by bar:  'r:1 G4:.5 A4 B4:2~ | [E3 B3 E4]:2 r'
//   name and octave (C4 the middle of the piano), ':' and its length in beats (kept until another is given), r a rest, [ ... ] together, % the bar before once more.
//   After the length: ~ shake   ! hard   , soft   ' short   m palm on the strings   x dead stroke   > tied over to the next place without a new stroke (hammer, pull)   / slide into it   ^ and ^^ bend up by one, two semitones   = the note before goes on (over the bar line)
// A line of drums, sixteen steps to a bar: 1 to 9 how hard, x = 8, X = 9, o = 5, . nothing, r two quick ones (6), R two quick ones (8). % the bar before.
// A bar has four beats, or as many as the score says: `bar: 3` (3/4, a drum line of 12 or 6 steps), `bar: 6` (6/8 written in eighths: `beat` is an eighth, a drum line of 24, 12 or 6 steps).
// Chords share a bar evenly ('C G'), or say how long they last ('C:2 G:1').
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { hash, random } from './dsp.mjs';
const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
export const nameOf = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
export function midi(name) { const g = /^([A-G])(#|b)?(-?\d)$/.exec(name); if (!g) throw new Error(`no tone '${name}'`); return LETTER[g[1]] + (g[2] === '#' ? 1 : g[2] === 'b' ? -1 : 0) + 12 * (+g[3] + 1); }
const pc = (name) => (LETTER[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0) + 12) % 12;

/* ---- chords: what belongs, what may colour it ---- */
const KINDS = { '': [[0, 4, 7], [2, 9]], m: [[0, 3, 7], [2, 5, 10]], 5: [[0, 7], [2, 3, 4, 10]], 6: [[0, 4, 7, 9], [2]], m6: [[0, 3, 7, 9], [2, 5]], 7: [[0, 4, 7, 10], [2, 9]], m7: [[0, 3, 7, 10], [2, 5]], maj7: [[0, 4, 7, 11], [2, 9, 6]], add9: [[0, 2, 4, 7], [9]], madd9: [[0, 2, 3, 7], [5, 10]], maj9: [[0, 2, 4, 7, 11], [9, 6]], m9: [[0, 2, 3, 7, 10], [5]], m11: [[0, 2, 3, 5, 7, 10], []], 9: [[0, 2, 4, 7, 10], [9]], 13: [[0, 2, 4, 7, 9, 10], []], '9#11': [[0, 2, 4, 6, 7, 10], [9]], '7b9': [[0, 1, 4, 7, 10], [8, 9]], '13b9': [[0, 1, 4, 7, 9, 10], []], '7#5': [[0, 4, 8, 10], [2]], '7b13': [[0, 4, 7, 8, 10], [1, 2]], sus4: [[0, 5, 7], [2, 10]], sus2: [[0, 2, 7], [9]], '7sus4': [[0, 5, 7, 10], [2, 9]], '9sus4': [[0, 2, 5, 7, 10], [9]], '13sus4': [[0, 2, 5, 7, 9, 10], []], dim7: [[0, 3, 6, 9], [2, 5]], m7b5: [[0, 3, 6, 10], [2, 5]], 'maj9#11': [[0, 2, 4, 6, 7, 11], [9]] };
export function chord(text) { const g = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(text); if (!g || !KINDS[g[2]]) throw new Error(`no chord '${text}'`); const root = pc(g[1]), [tones, colours] = KINDS[g[2]]; return { text, root, bass: g[3] ? pc(g[3]) : root, tones: tones.map((t) => (root + t) % 12).concat(g[3] ? [pc(g[3])] : []), colours: colours.map((t) => (root + t) % 12), kind: g[2] }; }

/* ---- lines ---- */
export function line(text, inBar = 4, where = '') {
  const out = []; let len = 1, before = null; const bars = text.trim().split('|').map((b) => b.trim()); let bar = 0;
  for (const raw of bars) {
    const body = raw === '%' ? before : raw; if (body === null) throw new Error(`${where}: nothing before %`); before = body; let at = 0;
    for (const g of body.matchAll(/(\[[^\]]+\]|[A-G][#b]?-?\d|r)(?::([\d.]+))?([~!,'mx>/^=]*)/g)) {
      if (g[2]) len = +g[2]; const marks = g[3], how = marks.includes('m') ? 'mute' : marks.includes('x') ? 'dead' : marks.includes('>') ? 'hammer' : marks.includes('/') ? 'slide' : '';
      if (marks.includes('=')) { out.at(-1).beats += len; at += len; continue; }
      if (g[1] !== 'r') out.push({ beat: bar * inBar + at, beats: len * (marks.includes("'") ? 0.5 : 1), midi: g[1][0] === '[' ? g[1].slice(1, -1).trim().split(/\s+/).map(midi) : midi(g[1]), hard: marks.includes('!') ? 1 : marks.includes(',') ? -1 : 0, how, vib: marks.includes('~') ? 1 : 0, bend: (marks.match(/\^/g) || []).length }); at += len; }
    if (Math.abs(at - inBar) > 1e-6) throw new Error(`${where}, bar ${bar + 1}: ${at} beats in '${raw}'`); bar++;
  } return { notes: out, bars: bar };
}
export function steps(text, where = '', inBar = 4) { const out = []; let before = null, bar = 0; for (const raw of text.replace(/\s/g, '').split('|')) { const row = raw === '%' ? before : raw; if (!row || 4 * inBar % row.length) throw new Error(`${where}, bar ${bar + 1}: '${raw}'`); before = row; [...row].forEach((c, i) => { if (c === '.') return; const v = c === 'x' ? 8 : c === 'X' ? 9 : c === 'o' ? 5 : c === 'r' ? 6 : c === 'R' ? 8 : +c, beat = bar * inBar + i * inBar / row.length; out.push({ beat, v: v / 9 }); if (c === 'r' || c === 'R') out.push({ beat: beat + inBar / 2 / row.length, v: v / 9 * 0.82 }); }); bar++; } return { notes: out, bars: bar }; }

/* ---- a whole score ---- */
// Gives { bar (beats in one), round (beats), sections: [{ name, bar, bars }], chords: [{ beat, beats, ...chord }], parts: [{ ...part, notes }], drums: [{ layer, drum, notes }] } for the loop or for one ending.
export function read(score, only = null) {
  const inBar = score.bar || 4, list = only ? [[only, score.ends[only].bars]] : score.sections, sections = []; let bar = 0; for (const [name, bars] of list) { sections.push({ name, bar, bars }); bar += bars; } const chords = [], text = only ? score.ends[only].chords : score.chords;
  for (const s of sections) { const cells = (typeof text === 'string' ? text : text[s.name]).split('|').map((x) => x.trim()); if (cells.length !== s.bars) throw new Error(`${score.key} ${s.name}: ${cells.length} bars of chords for ${s.bars}`); let was = null; cells.forEach((cell, k) => { const names = (cell === '%' ? was : cell).split(/\s+/); was = names.join(' '); let at = 0; names.forEach((c, i) => { const [name, own] = c.split(':'), beats = own ? +own : inBar / names.length; chords.push({ beat: (s.bar + k) * inBar + (own ? at : i * inBar / names.length), beats, ...chord(name) }); at += beats; }); if (Math.abs(at - inBar) > 1e-6) throw new Error(`${score.key} ${s.name}, bar ${k + 1}: ${at} beats of chords in '${cell}'`); }); }
  const collect = (part, reader) => sections.flatMap((s) => { const text = part.notes[s.name]; if (!text) return []; const got = reader(text, inBar, `${score.key} ${part.name || part.drum} ${s.name}`); if (got.bars !== s.bars) throw new Error(`${score.key} ${part.name || part.drum} ${s.name}: ${got.bars} bars for ${s.bars}`); return got.notes.map((n) => ({ ...n, beat: n.beat + s.bar * inBar })); });
  const parts = score.parts.map((p) => ({ ...p, notes: collect(p, line) })).filter((p) => p.notes.length), drums = Object.entries(score.drums).flatMap(([layer, lanes]) => Object.entries(lanes).map(([drum, notes]) => ({ layer, drum, notes: collect({ drum, notes }, (t, n, w) => steps(t, w, n)) }))).filter((d) => d.notes.length);
  return { key: score.key, bar: inBar, approach: score.approach, sections, bars: bar, round: bar * inBar, chords, parts, drums };
}
// Beats to samples: the swing (0 straight, 0.33 a triplet: how late the second of two sixteenths comes, as a share of a sixteenth), a part's own lean in ms, a hand's small error.
// Jazz swings the eighths instead. score.eighths: where in the beat the second eighth falls (0.5 straight, 0.667 a triplet), a little otherwise in every bar (score.breath), for all alike.
// A part may have its own (feel.eighths, a soloist's are more even) and come late on the beat but not on the eighth between (feel.late, ms). Written thirds stay thirds. feel.accent: what
// is added to the strength on beats 1, 2, 3, 4 and between them.
export function jazzClock(score, own = null) {
  const eighths = own ?? score.eighths, bars = new Map(), share = (bar) => { if (!bars.has(bar)) bars.set(bar, eighths + (score.breath || 0) * Math.max(-1.6, Math.min(1.6, random(hash(score.key, 'breath', bar)).gauss()))); return bars.get(bar); };
  return (b) => { const k = Math.floor(b + 1e-6), f = Math.max(0, b - k), third = Math.abs(f - 1 / 3) < 2e-3 || Math.abs(f - 2 / 3) < 2e-3, s = share(Math.floor(k / 4)); return Math.round(score.beat * (k + (third ? f : f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s)))); };
}
export function place(score, notes, { lean = 0, loose = 0, seed = 1, strong = 0.8, range = 0.13, uneven = 0.04, late = 0, eighths = null, accent = null } = {}) {
  if (score.eighths) { const clock = jazzClock(score, eighths), c = random(hash(score.key, seed)); return notes.map((n) => { const k = Math.floor(n.beat + 1e-6), f = n.beat - k, on = Math.max(0, 1 - 2 * Math.min(f, 1 - f)), start = clock(n.beat), at = Math.max(-600, start + Math.round((lean + late * on + loose * Math.max(-2, Math.min(2, c.gauss()))) * 48)), end = clock(n.beat + n.beats), more = accent ? (f < 0.05 ? accent[k % 4] : accent[4]) : 0; return { ...n, at, long: Math.max(240, end - start), v: Math.min(1, Math.max(0.08, ((n.v ?? strong + range * n.hard) + more) * (1 + uneven * c.gauss()))) }; }); }
  const beat = score.beat, c = random(hash(score.kin || score.key, seed)), swing = score.swing || 0, clock = (b) => { const s = b * 4, k = Math.floor(s + 1e-6), f = s - k, late = k % 2 ? swing : 0, next = k % 2 ? 0 : swing; return Math.round(beat / 4 * (k + late + f * (1 + next - late))); };
  return notes.map((n) => { const at = Math.max(0, clock(n.beat) + Math.round((lean + loose * c.gauss()) * 48)), end = clock(n.beat + n.beats); return { ...n, at, long: Math.max(240, end - clock(n.beat)), v: Math.min(1, Math.max(0.08, (n.v ?? strong + range * n.hard) * (1 + uneven * c.gauss()))) }; });
}

/* ---- the check: every note against its chord, every pair against each other ---- */
export function check(piece, { tell = false } = {}) {
  const inBar = piece.bar || 4, at = (b) => { let k = 0; while (k + 1 < piece.chords.length && piece.chords[k + 1].beat <= b + 1e-6) k++; return piece.chords[k]; }, flat = [], out = { notes: 0, tone: 0, colour: 0, passing: 0, pedal: 0, clash: [], rubs: [], mud: [], list: [] };
  for (const p of piece.parts) if (p.play !== 'riser' && p.play !== 'turned') p.notes.forEach((n, i) => { for (const m of Array.isArray(n.midi) ? n.midi : [n.midi]) {
    const heard = m + (n.bend || 0), c = at(n.beat), later = at(n.beat + n.beats - 0.01), step = heard % 12, single = !Array.isArray(n.midi), before = single ? p.notes[i - 1] : null, after = single ? p.notes[i + 1] : null, leads = (o) => o && o.beat - n.beat <= 1.01 && [o.midi].flat().some((x) => Math.abs(x - heard) > 0 && Math.abs(x - heard) <= 2), near = (o) => o && !Array.isArray(o.midi) && Math.abs(o.midi + (o.bend || 0) - heard) <= 2 && Math.abs(o.midi + (o.bend || 0) - heard) > 0;
    const what = c.tones.includes(step) ? 'tone' : c.colours.includes(step) ? 'colour' : (n.beats <= 0.5 && (near(before) || near(after))) || (n.beats <= 1 && near(after) && near(before)) ? 'passing' : later !== c && later.tones.includes(step) && n.beats > 0.24 ? 'ahead' : piece.approach && n.beats <= 1 && leads(p.notes[i + 1]) ? 'ahead' : p.pedal ? 'pedal' : 'clash';
    out.notes++; if (what === 'ahead') out.passing++; else if (what === 'clash') out.clash.push(`${p.name} bar ${Math.floor(n.beat / inBar) + 1} beat ${(n.beat % inBar + 1).toFixed(2)}: ${nameOf(heard)} over ${c.text}`); else out[what]++; out.list.push([p.name, Math.floor(n.beat / inBar) + 1, +(n.beat % inBar + 1).toFixed(2), nameOf(heard), c.text, what]); flat.push({ p: p.name, m: heard, from: n.beat, to: n.beat + n.beats, c }); } });
  flat.sort((a, b) => a.from - b.from); for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length && flat[j].from < flat[i].to - 0.01; j++) { const a = flat[i], b = flat[j], both = Math.min(a.to, b.to) - b.from, low = Math.min(a.m, b.m), d = Math.abs(a.m - b.m); if (both < 0.4) continue; const where = `bar ${Math.floor(b.from / inBar) + 1} beat ${(b.from % inBar + 1).toFixed(2)}: ${a.p} ${nameOf(a.m)} with ${b.p} ${nameOf(b.m)} (${b.c.text})`; if (d % 12 === 1 && !/b9/.test(b.c.kind)) out.rubs.push(where); if (d > 0 && d < 5 && low < 45) out.mud.push(where); }
  if (tell) for (const l of out.list) console.log(l.join('\t')); return out;
}

// node score.mjs <key> [ending]: every note against its chord, and what the check finds, without rendering anything
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) { const [key, end] = process.argv.slice(2), found = check(read((await import(`./scores/${key}.mjs`)).default, end || null), { tell: true }); console.log(`\n${found.notes} notes: ${found.tone} of the chord, ${found.colour} colours, ${found.passing} in passing, ${found.pedal} held through, ${found.clash.length} against it; ${found.rubs.length} semitones between parts, ${found.mud.length} low thirds`); for (const x of [...found.clash, ...found.rubs, ...found.mud]) console.log('  ', x); }
