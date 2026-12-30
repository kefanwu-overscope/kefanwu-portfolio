// The brake play's sounds, worked out by Chrome without a loudspeaker: how loud each is, how much of it lies above 4 kHz (shrill), and that the
// sum of a hard moment does not clip.   node tools/play-tests/brakeSim-sound.cjs [folder for a WAV file of each]
const { bench } = require('./browser.cjs'), assert = require('node:assert/strict'), fs = require('node:fs');
// speeds are those of the drawing (m/s): 45.7 is the end of the straight, 17 the hairpin
const MOMENTS = { standing: { speed: 0 }, pulling: { speed: 15, push: 1 }, fast: { speed: 45.7, push: 1 }, coasting: { speed: 30 }, braking: { speed: 36, brake: 0.8 }, sliding: { speed: 24, slip: 1, turn: 0.8 }, kerb: { speed: 32, push: 0.5, kerb: 1 }, grass: { speed: 25, slip: 0.5, surface: { grass: 1 } }, gravel: { speed: 25, slip: 0.5, surface: { gravel: 1 } }, 'all at once': { speed: 45, push: 1, brake: 1, slip: 1, kerb: 1 } };
(async () => {
  const lab = await bench(); let bad = 0;
  try {
    const page = await lab.open('room=0'), found = await page.evaluate(async (moments) => {
      const { createAudio } = await import('/play/20270119/audio.js'), { CUES, driving } = await import('/play/20270119/brake-sound.js'), rate = 48000, all = {};
      const heard = async (seconds, make) => { const context = new OfflineAudioContext(1, seconds * rate, rate), audio = createAudio({ context, on: true }); audio.cues(CUES); await make(audio, context); const data = (await context.startRendering()).getChannelData(0); let peak = 0, sum = 0, high = 0, loudest = 0, low = 0; const w = 2400, k = 1 - Math.exp(-2 * Math.PI * 4000 / rate); for (let i = 4800; i < data.length; i++) { peak = Math.max(peak, Math.abs(data[i])); sum += data[i] ** 2; low += (data[i] - low) * k; high += (data[i] - low) ** 2; } for (let i = 0; i + w <= data.length; i += w >> 2) { let s = 0; for (let j = 0; j < w; j++) s += data[i + j] ** 2; loudest = Math.max(loudest, s / w); } const db = (x) => +(10 * Math.log10(Math.max(1e-9, x))).toFixed(1); return { peak: +peak.toFixed(3), loud: db(loudest), shrill: +(high / Math.max(1e-9, sum)).toFixed(3), data: Array.from(data, (x) => Math.round(32767 * x)) }; };
      for (const [name, set] of Object.entries(moments)) all[name] = await heard(2, (audio) => { const v = audio.voice(driving); v.set({ ...set, hold: true }); });
      for (const word of Object.keys(CUES)) all[word] = await heard(2, (audio) => audio.cue(word, { delay: 0.3 })); return all;
    }, MOMENTS);
    for (const [name, one] of Object.entries(found)) {
      const fine = one.peak < 0.85 && one.loud < -13 && one.loud > -48 && one.shrill < (name === 'sizzle' ? 0.9 : 0.32); if (!fine) bad++; console.log(`${fine ? 'ok  ' : 'FAIL'} ${name.padEnd(12)} peak ${String(one.peak).padEnd(6)} loudest 50 ms ${one.loud} dB  above 4 kHz ${(100 * one.shrill).toFixed(1)}%`);
      if (process.argv[2]) { fs.mkdirSync(process.argv[2], { recursive: true }); const pcm = Buffer.alloc(44 + 2 * one.data.length); pcm.write('RIFF', 0); pcm.writeUInt32LE(36 + 2 * one.data.length, 4); pcm.write('WAVEfmt ', 8); pcm.writeUInt32LE(16, 16); pcm.writeUInt16LE(1, 20); pcm.writeUInt16LE(1, 22); pcm.writeUInt32LE(48000, 24); pcm.writeUInt32LE(96000, 28); pcm.writeUInt16LE(2, 32); pcm.writeUInt16LE(16, 34); pcm.write('data', 36); pcm.writeUInt32LE(2 * one.data.length, 40); one.data.forEach((x, i) => pcm.writeInt16LE(Math.max(-32768, Math.min(32767, x)), 44 + 2 * i)); fs.writeFileSync(`${process.argv[2]}/${name.replace(/ /g, '-')}.wav`, pcm); }
    }
    assert.deepEqual(page.errors, []);
  } finally { await lab.close(); }
  console.log(bad ? `${bad} wrong` : 'all within their range'); process.exitCode = bad ? 1 : 0;
})();
