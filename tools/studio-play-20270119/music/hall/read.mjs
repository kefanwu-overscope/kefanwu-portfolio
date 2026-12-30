// Reads the hall's score with the studio's own reader. New here: a part may play another part's notes (`of`, `down` semitones, only in some sections); `end` is the closing of the sample and is no part of the loop.
//   node read.mjs [end]      every note against its chord, without a sound
import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { read as readScore, check } from '../score.mjs';
import score from './score.mjs';
export function read({ ending = false } = {}) {
  const parts = score.parts.map((p) => { if (!p.of) return p; const from = score.parts.find((q) => q.name === p.of), lower = (t) => t.replace(/([A-G]#?)(\d)/g, (_, n, o) => `${n}${+o - p.down / 12}`); return { ...p, notes: Object.fromEntries(p.only.map((s) => [s, lower(from.notes[s])])) }; });
  // a tone may go on into the next section ('D5:1.5= ...' at its beginning): the reader gets a rest there, the tone before is made longer afterwards
  const held = []; for (const p of parts) for (const s of Object.keys(p.notes)) { const g = /^\s*[A-G]#?\d:([\d.]+)=/.exec(p.notes[s]); if (g) { held.push([p.name, s, +g[1]]); p.notes = { ...p.notes, [s]: p.notes[s].replace(g[0], `r:${g[1]}`) }; } }
  const whole = { ...score, parts, sections: ending ? [...score.sections, ['end', 2]] : score.sections, chords: { ...score.chords, end: 'Dmaj9 | D' } }, piece = readScore(whole);
  for (const [name, section, beats] of held) { const at = piece.sections.find((s) => s.name === section).bar * 4, part = piece.parts.find((p) => p.name === name), last = part.notes.filter((n) => n.beat < at).at(-1); last.beats = at + beats - last.beat; }
  return piece;
}
export { score, check };
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const piece = read({ ending: process.argv[2] === 'end' }), found = check(piece); console.log(`${piece.bars} bars, ${(piece.round * score.beat / 48000).toFixed(3)} s, ${(60 * 48000 / score.beat).toFixed(3)} beats a minute, a multiple of 160 samples: ${(piece.round * score.beat) % 160 === 0}`);
  console.log(`${found.notes} notes: ${found.tone} of the chord, ${found.colour} colours, ${found.passing} in passing, ${found.clash.length} against it; ${found.rubs.length} semitones between parts, ${found.mud.length} low thirds`); for (const x of [...found.clash, ...found.rubs.map((r) => `rub ${r}`), ...found.mud.map((r) => `low ${r}`)]) console.log('  ', x);
  let bar = 0; for (const s of piece.sections) { const t = (s.bar * 4 * score.beat) / 48000; console.log(`   ${s.name.padEnd(7)} bar ${String(s.bar + 1).padStart(2)}  ${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}  ${s.bars} bars`); bar += s.bars; }
}
