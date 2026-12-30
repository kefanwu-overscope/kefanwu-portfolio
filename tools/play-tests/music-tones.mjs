// A set of music to test the player with, no music at all: every layer is a noise of its own that never repeats inside the loop, so that a gap, a double or a late layer cannot hide
// (a tone with whole waves would hide all three). Packed by the same tool as the real pieces.   tones(folder) -> { list, sounds }
import { pack, RATE } from '../studio-play-20270119/music-pack.mjs';

export function noise(seed, seconds, level = 0.3, channels = 2) {
  const length = Math.round(seconds * RATE), data = new Float32Array(length * channels); let x = (Math.imul(seed, 2654435761) ^ 0x9e3779b9) >>> 0 || 1, low = [0, 0];
  for (let i = 0; i < length; i++) for (let c = 0; c < channels; c++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; low[c] += (x / 2147483648 - 1 - low[c]) * 0.35; data[i * channels + c] = low[c] * level; }
  return { rate: RATE, channels, length, data };
}
// a low, pure tone: whatever clicks on it is heard far above it
export function hum(hz, seconds, level = 0.3) { const length = Math.round(seconds * RATE), data = new Float32Array(length * 2); for (let i = 0; i < length; i++) data[2 * i] = data[2 * i + 1] = level * Math.sin(2 * Math.PI * hz * i / RATE); return { rate: RATE, channels: 2, length, data }; }
// 20 seconds, 10 bars of 4/4 at 120: three pieces. `beat` comes with the game, `drive` with the heat, cold and hot are moods
export const SCORE = { set: 'test', bpm: 120, beats: 4, kbps: 192, layers: { base: {}, beat: { kbps: 96 }, drive: { heat: [0, 1] }, cold: { mood: 'cold' }, hot: { mood: 'hot' } }, endings: { won: {}, lost: {} } };
export function tones(folder, { seconds = 20, score = SCORE, make = null } = {}) {
  const names = [...Object.keys(score.layers), ...Object.keys(score.endings || {})], sounds = Object.fromEntries(names.map((name, k) => [name, make ? make(k, score.layers[name] ? seconds : 2.5) : noise(k + 11, score.layers[name] ? seconds : 2.5, 0.25, name === 'beat' ? 1 : 2)]));
  return { ...pack(score, (name) => sounds[name], { folder, scratch: folder || undefined }), sounds };
}
