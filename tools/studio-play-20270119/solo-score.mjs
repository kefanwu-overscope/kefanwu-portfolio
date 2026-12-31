// Reads one voice of a public-domain score written in LilyPond, from the pipe, and prints its notes bar by bar: `start:length pitch+pitch`, in quarters. Nothing is kept
// of the score itself. What it printed stands in tools/play-tests/solo-scores.mjs, beside which the songs are checked. It knows the marks these scores use, no more.
//   curl -s <address of the .ly> | node solo-score.mjs "<text just before the voice's {>" [quarters in a bar] [quarters of the pickup] [first bar] [last bar] [deutsch] [last]
// 'deutsch': h is b, b is b flat. 'last': of two endings the second only.
import fs from 'node:fs';
const [start, inBar = '4', pickup = '0', first = '1', last = '999', ...more] = process.argv.slice(2), raw = fs.readFileSync(0, 'utf8'), at = raw.indexOf(start), text = raw.slice(at + start.length).replace(/%\{[\s\S]*?%\}/g, ' ').replace(/%.*/g, ' ').replace(/#'?\([^()]*(\([^()]*\)[^()]*)*\)/g, (m) => (/^#'\(\d+ \. \d+\)$/.test(m) ? m : ' ')).replace(/\\markup\s*\\?\w*\s*(\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\})/g, ' ').replace(/"[^"]*"/g, ' " ');
if (at < 0) throw new Error(`no '${start}'`);
const words = text.match(/\\[A-Za-z]+|#'\(\d+ \. \d+\)|<<|>>|\\\\|[<>{}~|]|[a-hrsR](?:isis|eses|is|es|s(?![a-z]))*(?:[',]*)[!?]?(?:\d+\.*)?(?:\*\d+(?:\/\d+)?)*(?![a-z])|\d+\.*(?:\*\d+(?:\/\d+)?)*|[A-Za-z][\w.-]*|[^\s]/g);
const tongue = more.includes('deutsch'), ending = more.includes('last');
const BASE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: tongue ? 10 : 11, h: 11 }, STEP = { c: 0, d: 1, e: 2, f: 3, g: 4, a: 5, b: 6, h: 6 }, NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'], name = (m) => NAMES[m % 12] + (Math.floor(m / 12) - 1);
let i = 0, now = -Number(pickup), long = 1, relative = null, scale = 1, tie = false; const out = [];
const lengthOf = (d) => { const [, n, dots, by] = /^(\d+)(\.*)((?:\*\d+(?:\/\d+)?)*)$/.exec(d); let x = 4 / n * (2 - 0.5 ** dots.length); for (const m of by.split('*').filter(Boolean)) { const [a, b = 1] = m.split('/'); x *= a / b; } return x; };
const pitch = (w, from) => { const [, letter, alter = '', marks] = /^([a-h])((?:is|es|s)*)([',]*)/.exec(w), up = (marks.match(/'/g) || []).length - (marks.match(/,/g) || []).length, sharp = (alter.match(/is/g) || []).length - (alter.replace(/is/g, '').match(/e?s/g) || []).length; let octave = 3 + up;
  if (from) { octave = from.octave + up; const d = STEP[letter] - from.step; if (d > 3) octave--; else if (d < -3) octave++; } return { step: STEP[letter], octave, midi: 12 * (octave + 1) + BASE[letter] + sharp }; };
const NOTE = /^([a-h](?:isis|eses|is|es|s)*[',]*)[!?]?(\d+\.*(?:\*\d+(?:\/\d+)?)*)?$/, REST = /^([rsR])(\d+\.*(?:\*\d+(?:\/\d+)?)*)?$/;
function put(list) { if (words[i] === '\\rest') { i++; list = []; } const l = long * scale; if (list.length) { const same = tie && out.at(-1); if (same && list.every((m) => same.pitches.includes(m)) && Math.abs(same.at + same.long - now) < 1e-6) same.long += l; else out.push({ at: now, long: l, pitches: list }); } tie = false; now += l; }
function skip() { let depth = 0; do { if (words[i] === '{') depth++; if (words[i] === '}') depth--; i++; } while (depth && i < words.length); }
function related() { const was = relative; relative = words[i] === '{' ? { step: 0, octave: 4 } : pitch(words[i++]); i++; block(); relative = was; }
function block() { // after its {
  while (i < words.length) {
    const w = words[i++]; let m;
    if (w === '}') return; if (w === '{') { block(); continue; } if (w === '~') { tie = true; continue; }
    if (w === '\\relative') { related(); continue; }
    if (w === '\\repeat') { const kind = [words[i], i++][0]; while (!/^\d+$/.test(words[i])) i++; const times = +words[i++], from = i; for (let k = 0; k < (kind === 'u' || /unfold/.test(kind) ? times : 1); k++) { i = from; if (words[i] === '{') { i++; block(); } } continue; }
    if (w === '\\alternative' && ending) { while (words[i] !== '{') i++; i++; const ways = []; while (words[i] !== '}') if (words[i] === '{') { ways.push(i); skip(); } else i++; const after = i + 1; i = ways.at(-1) + 1; block(); i = after; continue; }
    if (w === '\\tuplet' || w === '\\times') { while (words[i] !== '{') i++; const was = scale; scale *= 2 / 3; i++; block(); scale = was; continue; }
    if (w === '\\scaleDurations') { const [, a, b] = /(\d+) \. (\d+)/.exec(words[i++]), was = scale; scale *= a / b; i++; block(); scale = was; continue; }
    if (w === '\\key' || w === '\\clef' || w === '\\bar' || w === '\\partial') { i++; continue; }
    if (w === '\\grace' || w === '\\appoggiatura' || w === '\\acciaccatura') { if (words[i] === '{') skip(); else i++; continue; }
    if (w === '<<') { while (words[i] !== '{' && words[i] !== '\\relative') i++; if (words[i++] === '{') block(); else related(); let depth = 1; while (depth && i < words.length) { if (words[i] === '<<') depth++; if (words[i] === '>>') depth--; i++; } continue; } // (two voices in one: the first)
    if (w === '<') { const list = []; let from = relative, head = null; while (words[i] !== '>') { const p = NOTE.exec(words[i++]); if (!p) continue; const one = pitch(p[1], from); if (from) from = one; head ??= one; list.push(one.midi); } i++; if (relative) relative = head; if (/^\d/.test(words[i])) long = lengthOf(words[i++]); put(list); continue; }
    if ((m = REST.exec(w))) { if (m[2]) long = lengthOf(m[2]); const [l, ...by] = [long]; now += l * scale; tie = false; continue; }
    if ((m = NOTE.exec(w))) { const one = pitch(m[1], relative); if (relative) relative = one; if (m[2]) long = lengthOf(m[2]); put([one.midi]); }
  }
}
let up = 0; while (words[i] !== '{' && words[i] !== '\\relative') { if (words[i] === '\\transpose') { up = pitch(words[i + 2]).midi - pitch(words[i + 1]).midi; i += 2; } i++; }
if (words[i++] === '{') block(); else related();
for (const n of out) n.pitches = n.pitches.map((m) => m + up);
const r = (x) => +x.toFixed(4), bars = new Map(); for (const n of out) { const bar = Math.floor(n.at / inBar + 1e-6) + 1; if (!bars.has(bar)) bars.set(bar, []); bars.get(bar).push(`${r(n.at - (bar - 1) * inBar)}:${r(n.long)} ${[...n.pitches].sort((a, b) => b - a).map(name).join('+')}`); }
for (const [bar, list] of bars) if (bar >= first && bar <= last) console.log(`${bar} | ${list.join(' | ')}`);
