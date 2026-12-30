// Takes a piece that music/render.mjs has written (its masters as WAV) over into the player's form.
//   node tools/studio-play-20270119/music-take.mjs <key ...> [--from=<folder of the masters>] [--to=<folder>] [--kbps=128]        (without --to: the score's own `folder` in assets/play, else 20270127/loops)
// The masters hold a bit more than one round; the loop is any whole round of them, and is taken so that it begins with beat 0 of the piece: there GO falls (music-files.md).
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RATE, pack, readWav } from './music-pack.mjs';

const HERE = fileURLToPath(new URL('./music/', import.meta.url)), given = (name, other) => process.argv.find((word) => word.startsWith(`--${name}=`))?.slice(name.length + 3) ?? other;
const from = given('from', join(process.env.TMP || join(HERE, 'work'), 'out')), to = given('to', undefined), kbps = +given('kbps', 128), ZERO = 960; // (beat 0 lies 20 ms into a master: a hand may be early)
// which layer answers to what in the game. A name that is not here sounds from 3-2-1 on
// (take: { <layer>: { kbps, mono: true } } in a score: what one layer may cost, and whether both sides are laid together)
const LAYERS = { base: {}, drive: { heat: [0.05, 0.85] } }, dB = (x) => 20 * Math.log10(x || 1e-9);

// a piece in several moods: `moods: { desert: '<key of its score>', ... }` and `first` in scores/<set>.mjs. The common ground is the base, each mood a layer of its own and a second one that answers to heat
const inMoods = (own) => ({ take: Object.fromEntries([['base', { ...own.take?.base }], ...Object.keys(own.moods).flatMap((mood) => [[mood, { mood, ...(mood === own.first && { start: true }), ...own.take?.mood }], [`${mood}-drive`, { mood, ...LAYERS.drive, ...own.take?.drive }]])]), file: (name) => { const [mood, drive] = name.split('-'), all = Object.values(own.moods); return name === 'base' ? `${all[0]}-root` : own.moods[mood] ? `${own.moods[mood]}-${drive ? 'drive' : 'mood'}` : `${own.moods[own.first]}-${name}`; } });
for (const key of process.argv.slice(2).filter((word) => !word.startsWith('--'))) {
  const own = await import(pathToFileURL(join(HERE, 'scores', `${key}.mjs`))), many = own.default.moods && inMoods(own.default), score = many ? (await import(pathToFileURL(join(HERE, 'scores', `${own.default.moods[own.default.first]}.mjs`)))).default : own.default, { read } = await import(pathToFileURL(join(HERE, 'score.mjs'))), round = read(score).round * score.beat;
  const layers = many ? many.take : Object.fromEntries((score.layers || ['base', 'drive']).map((name) => [name, { ...LAYERS[name], ...score.take?.[name] }])), endings = Object.fromEntries(Object.keys(score.ends || {}).map((name) => [name, { lead: ZERO }]));
  const mono = new Set(Object.keys(layers).filter((name) => layers[name].mono)); for (const name of mono) delete layers[name].mono;
  const count = score.count || 1; // how many of the score's beats the player counts as one: an ending begins with its next half beat (6/8 written in eighths: count 2, so that it is an eighth)
  const cut = (name) => { // beat 0 to beat 0 of the next round: its first beats out of the second round, where the end of the first still rings
    const { rate, channels, length, data } = readWav(readFileSync(join(from, `${many ? many.file(name) : `${key}-${name}`}.wav`))); if (!layers[name]) return { rate, channels, length, data }; if (Math.abs(length - (ZERO + round + score.join * score.beat - 1200 + 0.4 * RATE)) > 2) throw new Error(`${key}-${name}.wav is not what the score says now: render it again (render.mjs ${key})`);
    const over = Math.min(length - ZERO - round, score.join * score.beat - 1200), out = new Float32Array(round * channels); for (let i = 0; i < round; i++) { const at = ZERO + i + (i < over ? round : 0); for (let c = 0; c < channels; c++) out[i * channels + c] = data[at * channels + c]; }
    // where the two rounds meet they must be the same music: a step there would be heard once in every round
    let off = 0, all = 0; for (let i = over - 240; i < over + 240 && ZERO + round + i < length; i++) for (let c = 0; c < channels; c++) { const a = data[(ZERO + i) * channels + c], b = data[(ZERO + round + i) * channels + c]; off += (a - b) ** 2; all += b * b; } const apart = dB(Math.sqrt(off / (all || 1))); console.log(`   ${name}: the two rounds differ by ${apart.toFixed(1)} dB where they meet`); if (apart > -20) throw new Error(`${key} ${name}: the second round is not the first`);
    return mono.has(name) ? { rate, channels: 1, length: round, data: Float32Array.from({ length: round }, (_, i) => 0.5 * (out[2 * i] + out[2 * i + 1])) } : { rate, channels, length: round, data: out };
  };
  const { list, files } = pack({ set: key, bpm: +(60 * RATE / score.beat / count).toFixed(4), beats: (score.bar || 4) / count, kbps, layers, endings }, cut, { ...((to || own.default.folder) && { folder: to || resolve(HERE, '../../../assets/play', own.default.folder) }) }); let all = 0; for (const [file, bytes] of files) { all += bytes.length; console.log(`   ${file.padEnd(24)} ${(bytes.length / 1024).toFixed(0)} KB`); }
  console.log(`${key}: ${(list.length / RATE).toFixed(3)} s, ${list.bpm} beats a minute, ${(all / 1048576).toFixed(2)} MB in all`);
}
