// Packs the music of one game for the player (play/20270203/music.js; README.md, "Music"): loops and endings as WAV in, MP3 files and their list out.
//   node tools/studio-play-20270119/music-pack.mjs <folder with score.json and the .wav files> [folder to write to]
// score.json: { "set": "drive", "bpm": 128, "beats": 4, "kbps": 128,
//               "layers": { "base": {}, "beat": {}, "drive": { "heat": [0.1, 0.9] }, "desert": { "mood": "desert" } },   each from <name>.wav: exactly ONE loop, all of one length, 48 kHz
//               "endings": { "won": {}, "lost": {} } }                                                                  each from <name>.wav: from its first beat to its last sound
// A loop is cut from the SECOND round of the piece, so that what still rings over its end is heard at its beginning. The tool puts 0.48 s of the loop's end before it and
// 0.48 s of its beginning behind it. The player reads the file in pieces: every frame stands for itself (no bit reservoir, no header), so any row of frames can be decoded alone.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RATE = 48000, FRAME = 1152, PAD = 20 * FRAME, DELAY = 1105, GRID = 160; // PAD: 0.48 s on both sides. DELAY: what coder and decoder put before the sound (measured in Chrome, tools/play-tests/music-browser.cjs: 1105 samples). GRID: 1/300 s, a whole number of samples at 48000 and at 44100
const FFMPEG = process.env.FFMPEG || 'ffmpeg', OUT = fileURLToPath(new URL('../../assets/play/20270127/loops/', import.meta.url));

// 16, 24 or 32 bit or float WAV -> { rate, channels, length, data } (data: interleaved floats)
export function readWav(buffer) {
  if (buffer.toString('latin1', 0, 4) !== 'RIFF') throw new Error('not a WAV file'); let at = 12, fmt = null, body = null;
  while (at + 8 <= buffer.length) { const id = buffer.toString('latin1', at, at + 4), size = buffer.readUInt32LE(at + 4); if (id === 'fmt ') fmt = { kind: buffer.readUInt16LE(at + 8), channels: buffer.readUInt16LE(at + 10), rate: buffer.readUInt32LE(at + 12), bits: buffer.readUInt16LE(at + 22), sub: size >= 40 ? buffer.readUInt16LE(at + 32) : 0 }; if (id === 'data') body = buffer.subarray(at + 8, Math.min(buffer.length, at + 8 + size)); at += 8 + size + (size & 1); }
  const kind = fmt.kind === 0xfffe ? fmt.sub : fmt.kind, wide = fmt.bits / 8, n = Math.floor(body.length / wide), data = new Float32Array(n);
  const read = kind === 3 && wide === 4 ? (i) => body.readFloatLE(4 * i) : kind === 3 && wide === 8 ? (i) => body.readDoubleLE(8 * i) : wide === 2 ? (i) => body.readInt16LE(2 * i) / 32768 : wide === 3 ? (i) => body.readIntLE(3 * i, 3) / 8388608 : wide === 4 ? (i) => body.readInt32LE(4 * i) / 2147483648 : null; if (!read) throw new Error(`${fmt.bits} bits of kind ${kind}`);
  for (let i = 0; i < n; i++) data[i] = read(i); return { rate: fmt.rate, channels: fmt.channels, length: n / fmt.channels, data };
}
// samples (interleaved) -> MP3, every frame alone; `kbps * 3` bytes for each frame of 24 ms
export function encode(data, channels, kbps, scratch = tmpdir()) {
  const raw = join(scratch, `music-pack-${process.pid}.f32`), mp3 = join(scratch, `music-pack-${process.pid}.mp3`); writeFileSync(raw, Buffer.from(data.buffer, data.byteOffset, data.byteLength));
  try {
    const done = spawnSync(FFMPEG, ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(RATE), '-ac', String(channels), '-i', raw, '-c:a', 'libmp3lame', '-b:a', `${kbps}k`, '-compression_level', '0', '-reservoir', '0', '-write_xing', '0', '-id3v2_version', '0', mp3], { encoding: 'utf8' }); if (done.status !== 0) throw new Error(done.stderr || String(done.error));
    const bytes = readFileSync(mp3), size = kbps * 3; if (bytes.length % size) throw new Error(`${bytes.length} bytes are no row of frames of ${size}`);
    for (let at = 0; at < bytes.length; at += size) if (bytes[at] !== 0xff || (bytes[at + 1] & 0xfe) !== 0xfa || bytes[at + 4] || bytes[at + 5] & 0x80) throw new Error(`frame ${at / size} does not stand for itself`);
    return bytes;
  } finally { for (const file of [raw, mp3]) rmSync(file, { force: true }); }
}
// a loop with its end before it and its beginning behind it; an ending with silence round it
export function wrap({ data, channels, length }, loop) { const out = new Float32Array((length + 2 * PAD) * channels); for (let i = -PAD; i < length + PAD; i++) { const from = loop ? ((i % length) + length) % length : i; if (from >= 0 && from < length) for (let c = 0; c < channels; c++) out[(i + PAD) * channels + c] = data[from * channels + c]; } return out; }

export function pack(score, sounds, { folder = OUT, scratch } = {}) {
  const { set, bpm, beats = 4, kbps = 128 } = score, list = { set, rate: RATE, start: PAD + DELAY, length: 0, bpm, beats, layers: {}, endings: {} }, files = new Map(); let length = 0;
  for (const [kind, loop] of [['layers', true], ['endings', false]]) for (const [name, { kbps: own = kbps, ...more }] of Object.entries(score[kind] || {})) {
    const sound = sounds(name); if (sound.rate !== RATE) throw new Error(`${name}: ${sound.rate} Hz, wanted ${RATE}`);
    if (loop) { length ||= sound.length; if (sound.length !== length) throw new Error(`${name}: ${sound.length} samples, the others ${length}`); }
    const bytes = encode(wrap(sound, loop), sound.channels, own, scratch), file = `${set}-${name}.mp3`; files.set(file, bytes);
    list[kind][name] = { file, bytes: bytes.length, frame: own * 3, channels: sound.channels, ...(loop ? {} : { length: sound.length }), ...more };
  }
  list.length = length; if (length % GRID) console.warn(`${set}: a loop of ${length} samples is no whole number of 1/300 s: on a device at 44100 it is rounded by up to half a sample`);
  if (folder) { mkdirSync(folder, { recursive: true }); for (const [file, bytes] of files) writeFileSync(join(folder, file), bytes); writeFileSync(join(folder, `${set}.json`), `${JSON.stringify(list, null, 1)}\n`); }
  return { list, files };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const from = process.argv[2]; if (!from) { console.log('node music-pack.mjs <folder with score.json and .wav files> [folder to write to]'); process.exit(1); }
  const { list, files } = pack(JSON.parse(readFileSync(join(from, 'score.json'), 'utf8')), (name) => readWav(readFileSync(join(from, `${name}.wav`))), { folder: process.argv[3] || OUT });
  for (const [file, bytes] of files) console.log(file.padEnd(28), `${(bytes.length / 1024).toFixed(0)} KB`); console.log(`${list.set}: ${(list.length / RATE).toFixed(3)} s`);
}
