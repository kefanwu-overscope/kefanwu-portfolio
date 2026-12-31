// How loud the machine's sound words are, worked out by Chrome without a loudspeaker (OfflineAudioContext), through the whole chain of audio.js:
// nothing clips, and no word is much louder or softer than its kind.   node tools/play-tests/sound-browser.cjs [folder for sounds.json]
const { bench } = require('./browser.cjs'), assert = require('node:assert/strict'), fs = require('node:fs');
// the loudest 50 ms of each, in dB below full scale (RMS): what the ear takes for its loudness. Small sounds are meant to be small.
const WANTED = { press: [-27, -15], release: [-34, -20], clunk: [-27, -15], tick: [-44, -28], bell: [-24, -13], go: [-24, -13], good: [-26, -14], miss: [-24, -12], best: [-24, -12], end: [-26, -13] };
(async () => {
  const lab = await bench(); let bad = 0;
  try {
    const page = await lab.open('room=0');
    const found = await page.evaluate(async () => {
      const { createAudio, CUES, HUM } = await import('/play/20270203/audio.js'), rate = 48000, all = {};
      const heard = async (seconds, make) => {
        const context = new OfflineAudioContext(1, Math.round(seconds * rate), rate), audio = createAudio({ context, on: true });
        await make(audio, context); const data = (await context.startRendering()).getChannelData(0); let peak = 0, loudest = 0, last = 0; const window = Math.round(rate * 0.05);
        for (let i = 0; i < data.length; i++) { const level = Math.abs(data[i]); if (level > peak) peak = level; if (level > 0.001) last = i; }
        for (let i = 0; i + window <= data.length; i += window >> 2) { let sum = 0; for (let j = 0; j < window; j++) sum += data[i + j] ** 2; loudest = Math.max(loudest, sum / window); }
        const db = (x) => +(20 * Math.log10(Math.max(1e-6, x))).toFixed(1); return { peak: +peak.toFixed(3), peakDb: db(peak), loud: db(Math.sqrt(loudest)), until: +(last / rate).toFixed(2) };
      };
      // (after the master's own 40 ms of opening)
      for (const word of Object.keys(CUES)) all[word] = await heard(2.5, (audio) => audio.cue(word, { delay: 0.3 }));
      all['everything at once'] = await heard(2.5, (audio) => { for (const word of Object.keys(CUES)) for (const delay of [0.3, 0.31]) audio.cue(word, { delay: delay + (word === 'tick' ? 0.02 : 0) }); for (let i = 0; i < 6; i++) audio.tone({ freq: 110 * (i + 1), seconds: 1.5, gain: 0.35, delay: 0.3 }); });
      all.hum = await heard(2, (audio) => { audio.voice(HUM); });
      return all;
    });
    for (const [word, one] of Object.entries(found)) { const wanted = WANTED[word], fine = one.peak < 0.98 && one.peak > 0 && (!wanted || (one.loud >= wanted[0] && one.loud <= wanted[1])); if (!fine) bad++; console.log(`${fine ? 'ok  ' : 'FAIL'} ${word.padEnd(19)} peak ${String(one.peak).padEnd(6)} (${one.peakDb} dB)  loudest 50 ms ${one.loud} dB  until ${one.until} s`); }
    if (process.argv[2]) { fs.mkdirSync(process.argv[2], { recursive: true }); fs.writeFileSync(`${process.argv[2]}/sounds.json`, JSON.stringify(found, null, 1)); }
    assert.deepEqual(page.errors, []);
  } finally { await lab.close(); }
  console.log(bad ? `${bad} wrong` : 'all within their range'); process.exitCode = bad ? 1 : 0;
})();
