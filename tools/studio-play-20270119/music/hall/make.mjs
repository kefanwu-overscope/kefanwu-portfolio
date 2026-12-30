// From the score to two finished layers and to the sample. (Not render.mjs: that masters both layers together and takes the difference. Here each layer is a true sound of its own, as music-files.md asks,
// so `open` may come and go with every step of a visitor; and the round is folded into a circle before the rooms and the masters, so it has no seam to hide.)
//   node make.mjs [--stems]     the loop:   <HALL_TMP>/out/hall-base.wav, hall-open.wav, hall-full.wav, hall-notes.json (and every part), and the figures
//   node make.mjs --once        the sample: <HALL_TMP>/out/hall-once.wav, the piece once with its written end
// HALL_TMP: a folder of one's own for what is worked out (finished parts are kept there and used again)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { fileURLToPath } from 'node:url';
import { RATE, amp, stereo, add, wav, hash, clamp, limit, filter } from '../dsp.mjs'; import { force } from '../drums.mjs'; import * as strings from '../strings.mjs'; import * as synth from '../synth.mjs'; import { twoFingers } from '../live.mjs';
import { place } from '../score.mjs'; import { strip, mixdown, master, pushed } from '../mix.mjs'; import { tell, loudness, truePeak, seam, mono } from '../measure.mjs';
import { flue, hit, STAND } from './voices.mjs'; import { read, score, check } from './read.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)); export const WORK = process.env.HALL_TMP || path.join(os.tmpdir(), 'hall-music'), OUT = path.join(WORK, 'out'); const KEEP = path.join(WORK, 'parts'), ZERO = 960;
const twice = (x) => ({ l: x, r: Float32Array.from(x) }), PLAYERS = { ...synth, flue, twoFingers, oneGuitar: (l, n, o) => twice(strings.oneGuitar(l, n, o)), bareGuitar: (l, n, o) => twice(strings.strung(l, n, o)) };

/* ---- the mix: one hand on every fader ---- */
export const MIX = {
  echo: { left: 0.75, right: 1.25, again: 0.28, low: 420, high: 2600, room: 'plate' }, back: 0.1,
  rides: { door: [-2.5, -1.5], tune: -0.5, walk: -0.8, reply: -1, back: 0, bridge: [-2, -0.5], rest: -1.5, climb: [-1.5, 0], lift: 1, turn: [-1, -3], end: -3 },
  base: { drums: { press: { threshold: -20, ratio: 1.6, attack: 0.02, release: 0.14, knee: 8 }, tape: 0.8 }, master: { eq: [['peak', 420, 0.7, -1], ['shelf-high', 3500, 0.7, 1]], glue: { threshold: -17, ratio: 1.5, attack: 0.03, release: 0.25 }, tape: 0.9, low: 220, width: 1, ceiling: -4.6, clip: 1 }, loud: -20 },
  open: { master: { eq: [['high', 170, 0.7], ['shelf-high', 3000, 0.7, 1.5]], glue: { threshold: -14, ratio: 1.3, attack: 0.04, release: 0.3 }, tape: 0.5, low: 220, width: 1, ceiling: -5.5 } },
};

/* ---- parts, worked out by several hands and kept ---- */
const SELF = ['../dsp.mjs', '../strings.mjs', '../synth.mjs', '../live.mjs', './voices.mjs'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8')), own = (play) => SELF[0] + (play === 'flue' ? SELF[4] : /uitar|Fingers/.test(play) ? SELF[1] + SELF[3] : SELF[2]);
const save = (file, s) => { const n = s.l.length, f = new Float32Array(2 * n); f.set(s.l); f.set(s.r, n); fs.writeFileSync(file, Buffer.from(f.buffer)); }, load = (file) => { const b = fs.readFileSync(file), f = new Float32Array(b.buffer, b.byteOffset, b.length / 4), n = f.length / 2; return { l: f.slice(0, n), r: f.slice(n) }; };
if (!isMainThread) parentPort.on('message', (j) => { try { save(j.file, PLAYERS[j.play](j.notes, j.n, j.options)); parentPort.postMessage({}); } catch (e) { parentPort.postMessage({ error: String(e.stack || e) }); } });
async function playAll(jobs, tag) {
  fs.mkdirSync(KEEP, { recursive: true }); const list = jobs.map((j) => ({ ...j, file: path.join(KEEP, `${tag}-${j.name}-${hash(JSON.stringify([j.play, j.n, j.options, j.notes]), own(j.play)).toString(36)}.f32`) })), todo = list.filter((j) => !fs.existsSync(j.file)).sort((a, b) => b.notes.length - a.notes.length);
  for (const j of todo) for (const f of fs.readdirSync(KEEP)) if (f.startsWith(`${tag}-${j.name}-`)) fs.rmSync(path.join(KEEP, f)); // (only the last try of each part is kept)
  if (todo.length) await new Promise((done, fail) => { let left = todo.length; for (let h = 0; h < Math.min(4, todo.length); h++) { const w = new Worker(fileURLToPath(import.meta.url)), next = () => { const j = todo.shift(); if (j) w.postMessage(j); else w.terminate(); }; w.on('message', (m) => { if (m.error) return fail(new Error(m.error)); if (!--left) done(); next(); }); w.on('error', fail); next(); } });
  return list.map((j) => load(j.file));
}
// a line in dB through the sections, bent softly round their corners; in a circle when it is the loop
function line(piece, at, n, before, round) {
  const y = new Float32Array(n); if (!at) return y.fill(1); const L = round || n, bar = 4 * score.beat, x = new Float32Array(L); let last = 0; for (const s of piece.sections) { const v = at[s.name] ?? (s.name === 'end' ? last : 0), [a, b] = Array.isArray(v) ? v : [v, v]; last = b; for (let i = s.bar * bar; i < Math.min(L, (s.bar + s.bars) * bar); i++) x[i] = a + (b - a) * (i - s.bar * bar) / (s.bars * bar); } if (!round) for (let i = piece.bars * bar; i < L; i++) x[i] = last;
  const w = 6000, mod = (i) => (round ? ((i % L) + L) % L : clamp(i, 0, L - 1)), z = new Float32Array(L); let sum = 0; for (let i = -w; i <= w; i++) sum += x[mod(i)]; for (let i = 0; i < L; i++) { z[i] = amp(sum / (2 * w + 1)); sum += x[mod(i + w + 1)] - x[mod(i - w)]; } for (let i = 0; i < n; i++) y[i] = z[mod(i - before)]; return y;
}
const sing = (list) => list.map((o, i) => ({ ...o, v: clamp(o.v + 0.011 * (o.midi - 78) - (list[i + 1] && list[i + 1].at - o.at - o.long < 4000 ? 0 : 0.05), 0.12, 1) })); // higher is a little louder, the last tone of a breath a little softer

export async function build({ once = false, gains = null } = {}) {
  const piece = read({ ending: once }), round = piece.round * score.beat, before = once ? 12000 : 8 * RATE, length = before + round + (once ? 4 : 3) * RATE, dryLength = round + 6 * RATE, song = { key: score.key, beat: score.beat, round, length, sections: piece.sections };
  // where a sound lies in the long strip of tape: once, or going round and round
  const lay = (dry) => { const out = stereo(length); for (const [a, b] of [[dry.l, out.l], [dry.r, out.r]]) { if (once) { for (let i = 0; i < length; i++) b[i] = a[i - before + ZERO] || 0; continue; } const ring = new Float32Array(round); for (let i = 0; i < a.length; i++) ring[(i - ZERO + round) % round] += a[i]; for (let i = 0; i < length; i++) b[i] = ring[(i - before + 100 * round) % round]; } return out; };
  const placed = (notes, how) => place(score, notes, how).map((o) => ({ ...o, at: o.at + ZERO }));
  const jobs = piece.parts.map((p) => { let list = placed(p.notes, { seed: p.of || p.name, ...p.feel }); if (p.sings) list = sing(list); return { name: p.name, play: p.play, n: dryLength, options: p.with || {}, notes: list.map(({ at, long, midi, v, how, vib, bend }) => ({ at, long, midi, v: +v.toFixed(4), how, vib, bend })) }; });
  const sounds = await playAll(jobs, once ? 'once' : 'loop'), hits = piece.drums.map((d) => ({ ...d, how: STAND[d.drum], list: place(score, d.notes, { seed: d.drum, lean: STAND[d.drum].lean, loose: STAND[d.drum].loose, uneven: 0.07 }) }));
  const kicks = hits.find((d) => d.drum === 'kick').list, turns = once ? [before] : [before - round, before, before + round], key = pushed(turns.flatMap((t) => kicks.map((k) => ({ ...k, at: k.at + t }))).filter((k) => k.at > -20000 && k.at < length), length, MIX.back), strips = [], whole = line(piece, MIX.rides, length, before, once ? 0 : round);
  const put = (name, layer, bus, m, dry) => { const s = strip(lay(dry), gains ? { ...m, loud: undefined, gain: gains[name] } : m, song, key), own = line(piece, m.ride, length, before, once ? 0 : round); for (const x of [s.l, s.r]) for (let i = 0; i < length; i++) x[i] *= own[i] * whole[i]; strips.push({ name, layer, bus, send: m.send, gain: s.gain, sound: s }); };
  piece.parts.forEach((p, k) => { const { rides, ...m } = p.mix; put(p.name, p.layer, p.bus || 'music', { ...m, ride: rides }, sounds[k]); sounds[k] = null; });
  for (const d of hits) { const dry = stereo(dryLength); d.list.forEach((o, i) => add(dry, hit(d.drum, o.v, i), force(o.v), 0, Math.max(0, o.at + ZERO))); put(d.drum, 'base', 'drums', { loud: d.how.loud, pan: d.how.pan, eq: d.how.eq, send: d.how.send }, dry); }
  return { piece, song, strips, before, round, length };
}
export async function render({ once = false, gains = null, desk = null } = {}) {
  const b = await build({ once, gains }), mixed = (layer) => mixdown(b.strips, b.song, [layer], { ...MIX, ...MIX[layer], rides: null }), base = master(mixed('base'), MIX.base.master, { loud: MIX.base.loud, gain: desk }), open = master(mixed('open'), MIX.open.master, { gain: base.gain }), full = stereo(b.length); add(full, base); add(full, open);
  return { ...b, base, open, full, desk: base.gain, gains: Object.fromEntries(b.strips.map((s) => [s.name, s.gain])) };
}
const cut = (s, a, n) => ({ l: s.l.subarray(a, a + n), r: s.r.subarray(a, a + n) }), short = (t) => Object.entries(t).map(([k, v]) => `${k} ${v}`).join('  ');
// how far a tune stands over all the rest between 500 and 4000 Hz while it sounds
function heard(r, name) { const band = (x) => { filter(x, 'high', 500, 0.7); return filter(x, 'low', 4000, 0.7); }, own = r.strips.find((s) => s.name === name), all = new Float32Array(r.length); for (const s of r.strips) for (let i = 0; i < r.length; i++) all[i] += 0.5 * (s.sound.l[i] + s.sound.r[i]); const t = mono(own.sound); for (let i = 0; i < r.length; i++) all[i] -= t[i]; band(all); band(t); const part = r.piece.parts.find((p) => p.name === name);
  return r.piece.sections.map((s) => { let e = 0, f = 0; for (const n of part.notes.filter((o) => o.beat >= s.bar * 4 && o.beat < (s.bar + s.bars) * 4)) for (let i = r.before + Math.round(n.beat * score.beat), z = i + Math.round(n.beats * score.beat); i < z; i++) { e += t[i] ** 2; f += all[i] ** 2; } return e > 1e-4 ? `${s.name} ${(10 * Math.log10(e / f)).toFixed(1)}` : null; }).filter(Boolean).join(', '); }

if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const t0 = performance.now(), once = process.argv.includes('--once'); fs.mkdirSync(OUT, { recursive: true }); const kept = path.join(OUT, 'hall-desk.json');
  if (once) { // the same faders as the loop, then one gain for the whole and a limiter that hardly works
    const { gains, desk } = JSON.parse(fs.readFileSync(kept, 'utf8')), r = await render({ once, gains, desk }); let g = -16.5 - loudness(r.full).integrated, s = null; for (let k = 0; k < 4; k++) { s = { l: r.full.l.map((v) => v * amp(g)), r: r.full.r.map((v) => v * amp(g)) }; s = limit(s, { ceiling: -3, release: 0.12 }); const off = -16.5 - loudness(s).integrated; if (Math.abs(off) < 0.03) break; g += off; }
    const n = s.l.length, away = 2 * RATE; for (const x of [s.l, s.r]) for (let i = 0; i < away; i++) x[n - 1 - i] *= Math.sin(0.5 * Math.PI * i / away) ** 2; fs.writeFileSync(path.join(OUT, 'hall-once.wav'), wav(s, 32)); console.log('once  ', short(tell(s)), ` limiter at most ${s.most.toFixed(1)}, ${(n / RATE).toFixed(1)} s, gain ${g.toFixed(1)}`);
  } else {
    const r = await render(), { before, round, piece } = r, found = check(piece), lap = (s) => cut(s, before, round); fs.writeFileSync(kept, JSON.stringify({ gains: r.gains, desk: r.desk })); console.log(`${piece.bars} bars, ${(round / RATE).toFixed(3)} s; ${found.notes} notes, ${found.clash.length} against their chord, ${found.rubs.length} semitones`);
    for (const k of ['full', 'base', 'open']) { fs.writeFileSync(path.join(OUT, `hall-${k}.wav`), wav(cut(r[k], before - ZERO, ZERO + round + 2 * RATE), 32)); console.log(k, short(tell(lap(r[k]))), r[k].held !== undefined ? ` limiter at most ${r[k].held.toFixed(1)}` : '', ` seam ${seam(r[k], before, round).under.toFixed(0)} dB under`); }
    for (const s of piece.sections) console.log(`   ${s.name.padEnd(7)}`, ['base', 'open', 'full'].map((k) => { const x = cut(r[k], before + s.bar * 4 * score.beat, s.bars * 4 * score.beat); return `${k} ${loudness(x).integrated.toFixed(1)}`; }).join('  '));
    for (const n of score.tunes) console.log(`   ${n} over the rest, 500 to 4000 Hz: ${heard(r, n)}`); console.log('parts  ', r.strips.map((s) => `${s.layer[0]}:${s.name} ${loudness(cut(s.sound, before, round)).integrated.toFixed(0)}`).join('  '), ' true peak of the sum', truePeak(lap(r.full)).toFixed(2));
    if (process.argv.includes('--stems')) for (const s of r.strips) fs.writeFileSync(path.join(OUT, `hall-part-${s.layer}-${s.name}.wav`), wav(cut(s.sound, before - ZERO, ZERO + round + 2 * RATE), 32));
    fs.writeFileSync(path.join(OUT, 'hall-notes.json'), JSON.stringify({ key: 'hall', name: score.name, beat: score.beat, sections: piece.sections, bars: piece.bars, chords: piece.chords.map((c) => [c.beat, c.beats, c.text]), parts: piece.parts.map((p) => ({ name: p.name, layer: p.layer, notes: p.notes.flatMap((n) => [n.midi].flat().map((m) => [n.beat, n.beats, m])) })), drums: piece.drums.map((d) => ({ name: d.drum, layer: d.layer, notes: d.notes.map((n) => [n.beat, n.v]) })) }));
  } console.log(`${((performance.now() - t0) / 1000).toFixed(0)} s of work`);
}
